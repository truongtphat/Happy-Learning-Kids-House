import type { Scene, SceneDraft } from '../scene';

export function buildScene(overrides: Partial<Scene> = {}): Scene {
  const scene: Scene = {
    schemaVersion: 1,
    sceneId: 'forest',
    name: { en: 'Forest', vi: 'Khu rừng' },
    background: 'background.webp',
    outfit: { head: 'leaf-crown', scarf: 'mustard', backpack: 'green' },
    friends: [
      {
        id: 'f1',
        image: 'bird.webp',
        place: { x: 29, bottom: 13.7, width: 8.5 },
        phonePlace: { x: 64, bottom: 5, width: 21.5 },
        turn: 0,
        flip: false,
        move: 'hop',
      },
    ],
    cheer: { kind: 'petals' },
  };
  return { ...scene, ...overrides };
}

/** The same scene as the Studio's editor holds it. */
export function buildSceneDraft(overrides: Partial<SceneDraft> = {}): SceneDraft {
  const { schemaVersion, background, outfit, friends, cheer } = buildScene();
  return { schemaVersion, background, outfit, friends, cheer, ...overrides };
}
