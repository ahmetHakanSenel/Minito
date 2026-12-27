import React, { useState } from 'react';
import { ScrollView, type ScrollViewProps } from 'react-native';

/**
 * A page that scrolls only when its content does not fit. One that can move by a hair even when
 * there is nothing below competes for every vertical drag on it, and a time wheel inside loses.
 */
export function FittingScrollView(props: ScrollViewProps) {
  const [room, setRoom] = useState(0);
  const [needed, setNeeded] = useState(0);
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      {...props}
      scrollEnabled={needed > room + 1}
      onLayout={(event) => setRoom(event.nativeEvent.layout.height)}
      onContentSizeChange={(_, height) => setNeeded(height)}
    />
  );
}
