import { notifications } from '../native';
import { onPlanNotificationPressed } from '../pressed';

jest.mock('../native', () => ({ notifications: jest.fn() }));

const response = (identifier: string) => ({ notification: { request: { identifier } } });

/** The phone's side: the press it still remembers, and whoever is listening for the next one. */
function phone(startedBy?: string) {
  let last = startedBy ? response(startedBy) : null;
  const listeners = new Set<(pressed: ReturnType<typeof response>) => void>();
  const api = {
    getLastNotificationResponse: () => last,
    clearLastNotificationResponse: jest.fn(() => {
      last = null;
    }),
    addNotificationResponseReceivedListener: (
      listener: (pressed: ReturnType<typeof response>) => void
    ) => {
      listeners.add(listener);
      return { remove: () => void listeners.delete(listener) };
    },
  };
  jest.mocked(notifications).mockReturnValue(api as never);
  const press = (identifier: string) =>
    listeners.forEach((listener) => listener(response(identifier)));
  return { api, press };
}

it('tells a pressed reminder from a pressed step notification', () => {
  const { press } = phone();
  const callback = jest.fn();
  onPlanNotificationPressed(callback);

  press('plan-reminder');
  press('step-end');

  expect(callback.mock.calls).toEqual([['reminder'], ['step']]);
});

it('leaves the end of a focus session alone', () => {
  const { api, press } = phone('session-end');
  const callback = jest.fn();
  onPlanNotificationPressed(callback);

  press('session-end');

  expect(callback).not.toHaveBeenCalled();
  expect(api.clearLastNotificationResponse).not.toHaveBeenCalled();
});

it('answers the press that started the app once, however often it is asked', () => {
  const { api } = phone('step-end');
  const callback = jest.fn();

  onPlanNotificationPressed(callback)();
  onPlanNotificationPressed(callback);

  expect(callback.mock.calls).toEqual([['step']]);
  expect(api.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
});

it('stops listening when unsubscribed', () => {
  const { press } = phone();
  const callback = jest.fn();

  onPlanNotificationPressed(callback)();
  press('plan-reminder');

  expect(callback).not.toHaveBeenCalled();
});

it('does nothing in a build without notifications', () => {
  jest.mocked(notifications).mockReturnValue(null);
  const callback = jest.fn();

  expect(() => onPlanNotificationPressed(callback)()).not.toThrow();
  expect(callback).not.toHaveBeenCalled();
});
