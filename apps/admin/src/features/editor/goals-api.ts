import { getApiClient } from '../../shared/api/api-client';
import { staffCall, type StaffResult } from '../session/staff-call';
import type { Goal } from './goals';

export const loadGoals = (): Promise<StaffResult<Goal[]>> =>
  staffCall(() => getApiClient().GET('/staff/goals'), {});
