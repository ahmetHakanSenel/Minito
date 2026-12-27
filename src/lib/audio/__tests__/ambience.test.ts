import { Ambience, type AmbiencePlayer } from '../ambience';
import { FADE_IN_MS, FADE_OUT_MS, FADE_SWITCH_MS } from '../fade';

class FakePlayer implements AmbiencePlayer {
  volume = 1;
  loop = false;
  playing = false;
  removed = false;
  constructor(readonly trackId: string) {}
  play = () => {
    this.playing = true;
  };
  pause = () => {
    this.playing = false;
  };
  remove = () => {
    this.removed = true;
  };
  onceLoaded = (listener: () => void) => {
    listener();
    return () => {};
  };
}

function setUp() {
  const players: FakePlayer[] = [];
  const ambience = new Ambience((trackId) => {
    const player = new FakePlayer(trackId);
    players.push(player);
    return player;
  });
  return { ambience, players };
}

const pass = (ms: number) => jest.advanceTimersByTimeAsync(ms + 100);
const audible = (players: FakePlayer[]) =>
  players.filter((player) => player.playing && !player.removed).map((player) => player.trackId);

describe('Ambience', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows a pause at once and lets the sound fade behind it', async () => {
    const { ambience, players } = setUp();
    void ambience.toggle('river');
    await pass(FADE_IN_MS);

    void ambience.toggle('river');
    expect(ambience.getState()).toEqual({ trackId: 'river', isPlaying: false });
    expect(players[0].playing).toBe(true);

    await pass(FADE_SWITCH_MS);
    expect(players[0].playing).toBe(false);
  });

  it('shows a new track at once, before the old one has faded', async () => {
    const { ambience, players } = setUp();
    void ambience.play('river');
    await pass(FADE_IN_MS);

    void ambience.toggle('drift');
    expect(ambience.getState()).toEqual({ trackId: 'drift', isPlaying: true });
    expect(audible(players)).toEqual(['river']);

    await pass(FADE_SWITCH_MS);
    expect(audible(players)).toEqual(['drift']);
  });

  it('keeps playing when a pause is taken back during its fade', async () => {
    const { ambience, players } = setUp();
    void ambience.play('river');
    await pass(FADE_IN_MS);
    void ambience.toggle('river');
    await jest.advanceTimersByTimeAsync(FADE_SWITCH_MS / 2);
    void ambience.toggle('river');
    await pass(FADE_IN_MS + FADE_SWITCH_MS);

    expect(ambience.getState().isPlaying).toBe(true);
    expect(audible(players)).toEqual(['river']);
    expect(players[0].volume).toBeCloseTo(0.7);
  });

  it('plays only the last of several quick choices', async () => {
    const { ambience, players } = setUp();
    void ambience.play('river');
    await pass(FADE_IN_MS);
    void ambience.play('drift');
    void ambience.play('theta');
    await pass(FADE_SWITCH_MS + FADE_IN_MS);

    expect(audible(players)).toEqual(['theta']);
    expect(players.map((player) => player.trackId)).toEqual(['river', 'theta']);
  });

  it('pausing while the next track is still coming in leaves silence, then resumes that track', async () => {
    const { ambience, players } = setUp();
    void ambience.play('river');
    await pass(FADE_IN_MS);
    void ambience.play('drift');
    void ambience.pause();
    await pass(FADE_SWITCH_MS);
    expect(audible(players)).toEqual([]);

    void ambience.resume();
    await pass(FADE_IN_MS);
    expect(audible(players)).toEqual(['drift']);
  });

  it('gives back the sound a session replaced', async () => {
    const { ambience, players } = setUp();
    void ambience.play('river');
    await pass(FADE_IN_MS);
    ambience.beginSession();
    void ambience.setSessionTrack('drift');
    await pass(FADE_SWITCH_MS + FADE_IN_MS);
    void ambience.endSession();
    await pass(FADE_SWITCH_MS + FADE_IN_MS);

    expect(audible(players)).toEqual(['river']);
  });

  it('falls silent after a session when nothing was playing before it', async () => {
    const { ambience, players } = setUp();
    ambience.beginSession();
    void ambience.setSessionTrack('drift');
    await pass(FADE_IN_MS);
    void ambience.endSession();
    expect(ambience.getState()).toEqual({ trackId: null, isPlaying: false });

    await pass(FADE_OUT_MS);
    expect(audible(players)).toEqual([]);
    expect(players[0].removed).toBe(true);
  });

  it('gives up quietly when a track cannot be loaded', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const ambience = new Ambience(() => {
      throw new Error('no such file');
    });
    await ambience.play('river');

    expect(ambience.getState()).toEqual({ trackId: null, isPlaying: false });
    warn.mockRestore();
  });
});
