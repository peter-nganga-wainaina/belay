import { type WidgetTaskHandlerProps } from 'react-native-android-widget';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

import { type WidgetSources } from '../widgetContent';
import { widgetTaskHandler } from '../widgetTaskHandler';

const widgetInfo = {
  widgetName: 'Today',
  widgetId: 7,
  width: 320,
  height: 250,
  screenInfo: {
    screenHeightDp: 800,
    screenWidthDp: 400,
    density: 2,
    densityDpi: 320,
    fontScale: 1,
  },
};

async function run(sources: WidgetSources, widgetAction: WidgetTaskHandlerProps['widgetAction']) {
  const renderWidget = jest.fn();
  await widgetTaskHandler(() => sources)({ widgetInfo, widgetAction, renderWidget });
  return renderWidget;
}

const spokenLabel = (renderWidget: jest.Mock) => {
  const drawn = renderWidget.mock.calls[0][0];
  return drawn.light.props.content;
};

let services: WidgetSources;
beforeEach(async () => {
  services = fakeServices(await createSignedInFake()).services;
  await services.tasks.add({ title: 'Pay rent', dueDate: null, shared: false });
});

test.each(['WIDGET_ADDED', 'WIDGET_UPDATE', 'WIDGET_RESIZED'] as const)(
  'on %s it draws the day in light and dark',
  async (action) => {
    const renderWidget = await run(services, action);

    expect(renderWidget).toHaveBeenCalledTimes(1);
    const drawn = renderWidget.mock.calls[0][0];
    expect(drawn.light.props).toMatchObject({ scheme: 'light', height: 250 });
    expect(drawn.dark.props).toMatchObject({ scheme: 'dark', height: 250 });
    expect(spokenLabel(renderWidget)).toMatchObject({
      status: 'ready',
      items: [expect.objectContaining({ title: 'Pay rent' })],
    });
  },
);

test('a deleted widget or a tap draws nothing', async () => {
  expect(await run(services, 'WIDGET_DELETED')).not.toHaveBeenCalled();
  expect(await run(services, 'WIDGET_CLICK')).not.toHaveBeenCalled();
});

test('offline, a new widget says to open Belay and one already showing keeps its list', async () => {
  services.tasks.listOpenOrDoneSince = () => Promise.reject(new Error('offline'));
  jest.spyOn(console, 'warn').mockImplementation(() => {});

  const added = await run(services, 'WIDGET_ADDED');
  expect(spokenLabel(added)).toEqual({ status: 'unavailable' });

  expect(await run(services, 'WIDGET_UPDATE')).not.toHaveBeenCalled();
});
