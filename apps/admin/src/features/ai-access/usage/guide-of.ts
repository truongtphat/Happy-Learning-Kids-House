/** The guide an AI tool should have read before it calls this. The names are those of get_guide. */
const GUIDES: Record<string, string> = {
  create_lesson: 'lessons',
  start_lesson_version: 'lessons',
  update_lesson: 'lessons',
  check_lesson: 'lessons',
  submit_lesson: 'lessons',
  propose_level: 'curriculum',
  start_picture_upload: 'art',
  propose_coloring_picture: 'art',
  propose_crayons: 'art',
  propose_scene: 'scenes',
  propose_idea: 'ideas',
};

export const guideOf = (tool: string): string | undefined => GUIDES[tool];
