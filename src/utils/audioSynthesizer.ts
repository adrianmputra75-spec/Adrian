// Audio Synthesizer compatibility layer delegating to the unified SpatialSoundManager
import { spatialSoundManager, SpatialSoundManager } from './spatialSoundManager';

export { spatialSoundManager, SpatialSoundManager };
export const soundSynth = spatialSoundManager;
