import { FADE_IN_MS, FADE_OUT_MS, FADE_STEP_MS, FADE_SWITCH_MS, volumeAt } from './fade';

/** The part of a native player the ambience needs. */
export type AmbiencePlayer = {
  volume: number;
  loop: boolean;
  readonly playing: boolean;
  play: () => void;
  pause: () => void;
  remove: () => void;
  /** Calls back once, when the audio is ready to be heard. Returns the way to stop listening. */
  onceLoaded: (listener: () => void) => () => void;
};

export type AmbienceState = {
  trackId: string | null;
  isPlaying: boolean;
};

type Loaded = { player: AmbiencePlayer; trackId: string; stopListening: () => void };

const VOLUME = 0.7;

/**
 * Plays one ambience at a time and hands it over to focus sessions.
 *
 * `state` is what was asked for, and it changes the moment it is asked. The sound follows, because
 * it fades. A screen that waited for the fade would show the wrong button for up to a second and
 * a half after the tap, which reads as an app that did not notice.
 */
export class Ambience {
  private state: AmbienceState = { trackId: null, isPlaying: false };
  private listeners = new Set<() => void>();
  private loaded: Loaded | null = null;
  // Bumped by every request, so one that was waiting on a fade knows it has been overtaken.
  private request = 0;
  private beforeSession: AmbienceState | null = null;
  // The ramp in flight, with the promise waiting on it. Cancelling has to settle that promise:
  // a caller awaiting a fade it no longer owns must still be let go.
  private fade: {
    timer: ReturnType<typeof setInterval>;
    settle: (reachedTarget: boolean) => void;
  } | null = null;

  constructor(private readonly createPlayer: (trackId: string) => AmbiencePlayer) {}

  getState = (): AmbienceState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  play = async (trackId: string): Promise<void> => {
    const request = ++this.request;
    this.setState({ trackId, isPlaying: true });

    // Let the outgoing track leave rather than cutting it off mid-note.
    const outgoing = this.loaded;
    if (outgoing?.player.playing) await this.fadeTo(outgoing.player, 0, FADE_SWITCH_MS);
    if (request !== this.request) return;

    this.release();
    try {
      const player = this.createPlayer(trackId);
      // An ambience shorter than the session simply comes round again.
      player.loop = true;
      player.volume = 0;
      this.loaded = { player, trackId, stopListening: () => {} };
      // The fade-in waits for the audio. Ramping a player that has not started yet would spend
      // the fade in silence, and the track would still arrive at full volume.
      this.loaded.stopListening = player.onceLoaded(() => {
        if (this.loaded?.player === player && this.state.isPlaying) {
          void this.fadeTo(player, VOLUME, FADE_IN_MS);
        }
      });
      player.play();
    } catch (error) {
      console.warn('Error playing audio:', error);
      this.release();
      this.setState({ trackId: null, isPlaying: false });
    }
  };

  pause = async (fadeMs: number = FADE_SWITCH_MS): Promise<void> => {
    if (!this.state.isPlaying) return;
    this.request++;
    this.setState({ ...this.state, isPlaying: false });

    const loaded = this.loaded;
    if (!loaded) return;
    // Cut short means something else, a resume or a new track, already owns this player.
    if (!(await this.fadeTo(loaded.player, 0, fadeMs))) return;
    if (this.loaded === loaded && !this.state.isPlaying) loaded.player.pause();
  };

  resume = async (): Promise<void> => {
    const { trackId } = this.state;
    if (!trackId) return;
    const loaded = this.loaded;
    if (loaded?.trackId !== trackId) {
      await this.play(trackId);
      return;
    }
    this.request++;
    this.setState({ trackId, isPlaying: true });
    try {
      loaded.player.play();
      await this.fadeTo(loaded.player, VOLUME, FADE_IN_MS);
    } catch (error) {
      console.warn('Error resuming audio:', error);
      this.setState({ trackId, isPlaying: false });
    }
  };

  /** What tapping a track does: start it, or pause and resume the one already chosen. */
  toggle = (trackId: string): Promise<void> => {
    if (this.state.trackId !== trackId) return this.play(trackId);
    return this.state.isPlaying ? this.pause() : this.resume();
  };

  // --------------------------------------------------------------------------
  // Focus sessions borrow the player and hand it back.
  //
  // A session may pick its own ambience, or silence. Whatever the person was listening to on the
  // home screen is paused for the session rather than thrown away, and restored when it ends.
  // --------------------------------------------------------------------------

  /** Idempotent within one session, so the setup sheet and the timer can both call it. */
  beginSession = (): void => {
    this.beforeSession ??= this.state;
  };

  /** Switches the session's ambience; `null` is silence. */
  setSessionTrack = async (trackId: string | null): Promise<void> => {
    if (!trackId) {
      await this.pause();
    } else if (trackId !== this.state.trackId) {
      await this.play(trackId);
    } else if (!this.state.isPlaying) {
      // Same track: keep its position instead of restarting it.
      await this.resume();
    }
  };

  /** Puts back exactly what was playing (or paused) before the session began. */
  endSession = async (): Promise<void> => {
    const before = this.beforeSession;
    this.beforeSession = null;
    if (!before) return;

    if (before.isPlaying) {
      await this.setSessionTrack(before.trackId);
    } else if (before.trackId === this.state.trackId) {
      // The long fade: a session is ending, and it should sound like one.
      await this.pause(FADE_OUT_MS);
    } else {
      // The session replaced the track. The previous one is selected again but silent, exactly
      // as it was; resuming it later loads it on demand.
      this.request++;
      this.setState({ trackId: before.trackId, isPlaying: false });
      const loaded = this.loaded;
      if (!loaded) return;
      if (loaded.player.playing && !(await this.fadeTo(loaded.player, 0, FADE_OUT_MS))) return;
      if (this.loaded === loaded) this.release();
    }
  };

  /** Players are native objects that live until released; nothing may outlive the app's root. */
  release = (): void => {
    this.cancelFade();
    const loaded = this.loaded;
    this.loaded = null;
    if (!loaded) return;
    loaded.stopListening();
    try {
      loaded.player.pause();
      loaded.player.remove();
    } catch (error) {
      console.warn('Error releasing audio player:', error);
    }
  };

  private setState(next: AmbienceState): void {
    if (next.trackId === this.state.trackId && next.isPlaying === this.state.isPlaying) return;
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }

  private cancelFade(reachedTarget = false): void {
    const fade = this.fade;
    this.fade = null;
    if (!fade) return;
    clearInterval(fade.timer);
    fade.settle(reachedTarget);
  }

  /**
   * Walks a player's volume to `target`, resolving true when it arrives. It always resolves: when
   * the ramp is cut short it resolves false, the caller's cue that someone else now owns this
   * player and it should keep its hands off.
   */
  private fadeTo(player: AmbiencePlayer, target: number, durationMs: number): Promise<boolean> {
    this.cancelFade();
    const from = player.volume;
    if (Math.abs(from - target) < 0.01) return Promise.resolve(true);

    return new Promise((resolve) => {
      const startedAt = Date.now();
      const timer = setInterval(() => {
        const elapsed = Date.now() - startedAt;
        try {
          player.volume = volumeAt(from, target, elapsed, durationMs);
        } catch {
          // Released underneath the ramp.
          this.cancelFade();
          return;
        }
        if (elapsed >= durationMs) this.cancelFade(true);
      }, FADE_STEP_MS);
      this.fade = { timer, settle: resolve };
    });
  }
}
