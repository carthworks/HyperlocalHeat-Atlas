import { Canvas } from '@react-three/fiber';
import type { DistrictWeatherResponse, LayerKey, StateFocus } from '../../types/weather';
import { CameraRig, type FlyRequest } from './CameraRig';
import { DioramaBase } from './DioramaBase';
import { HexMap, type HoveredCellInfo } from './HexMap';
import { PostProcessing } from './PostProcessing';
import { SceneLighting } from './SceneLighting';
import { SeaLife } from './SeaLife';
import { WeatherEffects } from './WeatherEffects';

interface HeatSceneProps {
  data: readonly DistrictWeatherResponse[] | null;
  startIndex: number;
  layer: LayerKey;
  hour: number;
  wave: number;
  hourOfDay: number;
  cloudCover: number;
  isRaining: boolean;
  rainByDistrict: readonly number[];
  peakFeelsLike: number;
  shadowsEnabled: boolean;
  reducedMotion: boolean;
  focusState: StateFocus;
  showSeaLife: boolean;
  showCityLabels: boolean;
  showStateLabels: boolean;
  landscape: boolean;
  landscapeColors: 'heat' | 'natural';
  showRivers: boolean;
  flyRequest: FlyRequest | null;
  onSelectDistrict: (districtIndex: number) => void;
  onHoverChange: (info: HoveredCellInfo | null) => void;
}

export function HeatScene({
  data,
  startIndex,
  layer,
  hour,
  wave,
  hourOfDay,
  cloudCover,
  isRaining,
  rainByDistrict,
  peakFeelsLike,
  shadowsEnabled,
  reducedMotion,
  focusState,
  showSeaLife,
  showCityLabels,
  showStateLabels,
  landscape,
  landscapeColors,
  showRivers,
  flyRequest,
  onSelectDistrict,
  onHoverChange,
}: HeatSceneProps) {
  const isDay = hourOfDay >= 6 && hourOfDay < 18.5;
  const heatIntensity = Math.max(0, Math.min(1, (peakFeelsLike - 30) / 20));

  return (
    <div id="gl">
      <Canvas
        shadows={shadowsEnabled ? 'soft' : false}
        dpr={[1, 2]}
        camera={{ position: [6, 62, 58], fov: 38, near: 0.5, far: 800 }}
        gl={{ antialias: true }}
      >
        <SceneLighting hourOfDay={hourOfDay} shadowsEnabled={shadowsEnabled} />
        <DioramaBase />
        {showSeaLife && <SeaLife hourOfDay={hourOfDay} reducedMotion={reducedMotion} />}
        <HexMap
          data={data}
          startIndex={startIndex}
          layer={layer}
          hour={hour}
          wave={wave}
          shadowsEnabled={shadowsEnabled}
          focusState={focusState}
          showCityLabels={showCityLabels}
          showStateLabels={showStateLabels}
          landscape={landscape}
          landscapeColors={landscapeColors}
          showRivers={showRivers}
          onSelectDistrict={onSelectDistrict}
          onHoverChange={onHoverChange}
        />
        <WeatherEffects
          cloudCover={cloudCover}
          isRaining={isRaining}
          rainByDistrict={rainByDistrict}
          reducedMotion={reducedMotion}
        />
        <CameraRig flyRequest={flyRequest} />
        <PostProcessing
          heatIntensity={heatIntensity}
          isDay={isDay}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
