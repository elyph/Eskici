import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import type { PxRect } from './canvas';

type Props = {
  rects: readonly PxRect[];
  /** Çizimin piksel genişliği / yüksekliği */
  w: number;
  h: number;
  /** Bir pikselin ekrandaki boyutu */
  scale?: number;
  /** true: kapsayıcının tam genişliğini kaplar, en-boy oranı korunur */
  fill?: boolean;
  label?: string;
};

/** Piksel dikdörtgen listesini keskin kenarlı SVG olarak basar. */
export const PixelArt = memo(function PixelArt({ rects, w, h, scale = 4, fill, label }: Props) {
  const svg = (
    <Svg
      width={fill ? '100%' : w * scale}
      height={fill ? '100%' : h * scale}
      viewBox={`0 0 ${w} ${h}`}
      // tipte yok ama web'de kenar yumuşatmayı kapatır; native tarafta yok sayılır
      {...({ shapeRendering: 'crispEdges' } as object)}
      accessible={!!label}
      accessibilityLabel={label}
    >
      {rects.map((r, i) => (
        <Rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </Svg>
  );
  return fill ? <View style={{ width: '100%', aspectRatio: w / h }}>{svg}</View> : svg;
});
