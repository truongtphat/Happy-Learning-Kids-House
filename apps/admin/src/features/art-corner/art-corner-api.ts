import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { staffCall, type StaffResult } from '../session/staff-call';

type Schemas = components['schemas'];
export type ArtName = Schemas['ArtName'];
export type ColoringPicture = Schemas['ColoringPictureResponse'];
export type CrayonBox = Schemas['CrayonBox'];
export type PublishedArtCorner = Schemas['ArtCornerFile'];
export type CrayonKit = { boxes: CrayonBox[]; sizes: number[] };
export type ArtCorner = CrayonKit & {
  pictures: ColoringPicture[];
  published: PublishedArtCorner | null;
};
export type PictureChange = Partial<Pick<ColoringPicture, 'name' | 'theme' | 'shown'>>;

const ERROR_KEYS: Record<string, string> = {
  missing_name: 'artCorner.errors.missingName',
  no_visible_box: 'artCorner.errors.noVisibleBox',
  picture_too_large: 'artCorner.errors.tooMuchDetail',
  too_many_pictures: 'artCorner.errors.tooManyPictures',
  order_mismatch: 'artCorner.errors.changedElsewhere',
  version_conflict: 'artCorner.errors.changedElsewhere',
  not_found: 'artCorner.errors.changedElsewhere',
};

function toArtCorner(response: Schemas['ArtCornerResponse']): ArtCorner {
  const { pictures, boxes, sizes, published } = response;
  return { pictures, boxes, sizes: sizes.map(Number), published };
}

async function readCorner(
  call: () => ReturnType<typeof fetchCorner | typeof postPublish>,
): Promise<StaffResult<ArtCorner>> {
  const result = await staffCall(call, ERROR_KEYS);
  return result.ok ? { ok: true, data: toArtCorner(result.data) } : result;
}

const fetchCorner = () => getApiClient().GET('/staff/art-corner');
const postPublish = () => getApiClient().POST('/staff/art-corner/publish');

export const getArtCorner = () => readCorner(fetchCorner);
export const publishArtCorner = () => readCorner(postPublish);

/** A new picture is hidden until it is shown on purpose. */
export function addPicture(mediaId: string, name: ArtName): Promise<StaffResult<ColoringPicture>> {
  return staffCall(
    () =>
      getApiClient().POST('/staff/art-corner/pictures', {
        body: { mediaId, name, theme: 'other' },
      }),
    ERROR_KEYS,
  );
}

export function changePicture(
  id: string,
  change: PictureChange,
): Promise<StaffResult<ColoringPicture>> {
  const body = { name: null, theme: null, shown: null, mediaId: null, ...change };
  return staffCall(
    () =>
      getApiClient().PATCH('/staff/art-corner/pictures/{id}', { params: { path: { id } }, body }),
    ERROR_KEYS,
  );
}

export function removePicture(id: string): Promise<StaffResult<unknown>> {
  return staffCall(
    () => getApiClient().DELETE('/staff/art-corner/pictures/{id}', { params: { path: { id } } }),
    ERROR_KEYS,
  );
}

export function orderPictures(ids: string[]): Promise<StaffResult<unknown>> {
  return staffCall(
    () => getApiClient().PUT('/staff/art-corner/pictures/order', { body: { ids } }),
    ERROR_KEYS,
  );
}

export function saveKit(kit: CrayonKit): Promise<StaffResult<unknown>> {
  return staffCall(() => getApiClient().PUT('/staff/art-corner/kit', { body: kit }), ERROR_KEYS);
}
