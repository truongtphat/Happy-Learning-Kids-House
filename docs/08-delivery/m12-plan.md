---
category: delivery
title: "M12 plan: my paths and adult supervision"
status: decided
updated: 2026-12-23
related:
  - 01-product/custom-learning-paths-spec.md
  - 05-policies/child-safety-and-privacy.md
  - 08-delivery/roadmap-tasks.md
---

# M12 plan: my paths and adult supervision

**Approved by the user on 2026-12-23, with its texts. Building is on hold until the user says to start:** M12-01 and M12-03 are `blocked` for that reason only; set them to `todo` then. This is phase A of the [proposal](../01-product/custom-learning-paths-spec.md).

## Goal
A parent puts our lessons in an order that suits their child, and sees correctly how much time the child spends and what they finish.

## What each person gets
| Who | Gets |
|---|---|
| Parent | A "Paths" tab: make up to 20 paths of up to 30 lessons and give one to each child |
| Parent | Real time per day over all devices, the last 4 weeks, and progress on the path |
| Child | "My path" at the little boat on the map: lessons in order, stars, also offline |

## Found while planning
| Problem in the app today | Effect | Fixed in |
|---|---|---|
| Only today's time is kept on the device | A day played offline is lost, or too low, for the parent | M12-01, M12-04 |
| With two devices, only the longer time counts | Time is shown too low, and the daily limit can be used once per device | M12-01, M12-04 |
| One invalid day makes the server refuse the whole sync | A device with a wrong clock cannot save progress | M12-01 |

## Choices in this plan
| Choice | Why |
|---|---|
| **One path per child at a time** | The child has one clear place to go. A parent can keep more paths and switch |
| **The path comes first** in "Next" on the map until it is finished | The adult chose it. All islands stay open |
| **Progress is shared** with the islands | One lesson, one result. A path made to repeat old lessons shows them as already finished, but they can be played again |
| **The daily limit counts all devices together** | This is what a parent means by 30 minutes. For a child with two devices it is stricter than today |
| Only published lessons; the path name is the only free text | No new content has to be checked for safety |
| The boat already on the map is the place | No new art |

## Not in M12
Making lessons, AI, teachers and classes, sharing, uploads, payments; minutes per lesson and curriculum filters (the catalog does not hold them); ready-made paths; several paths per child; downloading a whole path ahead (the next two lessons are).

## Order of work
| Wave | Cards |
|---|---|
| 1 | M12-00 your approval |
| 2 | M12-01 play time API · M12-03 shared path screen |
| 3 | M12-02 paths API |
| 4 | M12-TA API gate |
| 5 | M12-04 play time in the app, all texts |
| 6 | M12-05 my path · M12-06 path builder |
| 7 | M12-07 supervision view |
| 8 | M12-TB app gate |
| 9–10 | M12-08 security and privacy review · M12-09 milestone review |

All cards are in the [roadmap](roadmap-tasks.md#m12-my-paths-and-adult-supervision). M12 does not depend on the lawyer, accounts or deployment, and nothing in M3 or M7 waits for it. If the pilot becomes possible first, it can start without M12.

## Risks
| Risk | Answer |
|---|---|
| Parents do not want to make paths | M12-09 adds a pilot question; phase B is planned only if they do |
| The map gets crowded on small phones | Checked at every size in M12-TB. Fallback: only the bottom bar leads to the path |
| Changing the daily limit surprises families | Nothing is deployed yet; the settings text explains it |
| Two new kinds of data (paths, a random number per device) | In the notice and the download; for the lawyer's brief. They do not block building, only going live |
| Database key change for play time | Tested on a database with old rows in M12-TA |

## New texts
Approved 2026-12-23. "con" is used to the child, "bé" to the adult.

| Where | English | Tiếng Việt |
|---|---|---|
| Map, child | My path | Hành trình của con |
| Path finished, child | You finished every lesson here! | Con đã học xong tất cả các bài ở đây! |
| Lesson end, child | Back to my path | Về hành trình của con |
| Tab | Paths | Lộ trình |
| Title | Learning paths | Lộ trình học |
| Introduction | Choose lessons and put them in order. Your child finds them at the little boat on the map. | Chọn bài học và sắp xếp thứ tự. Bé sẽ thấy các bài này ở chiếc thuyền nhỏ trên bản đồ. |
| Empty | No paths yet. | Chưa có lộ trình nào. |
| Button | New path | Tạo lộ trình |
| Field | Name | Tên lộ trình |
| Field help | Your child sees this name. Please leave out full names and addresses. | Bé sẽ thấy tên này. Vui lòng không ghi họ tên đầy đủ hay địa chỉ. |
| List | In this path | Trong lộ trình |
| Count | 1 lesson / {{count}} lessons | {{count}} bài |
| Search | Find a lesson | Tìm bài học |
| Filter | All subjects | Tất cả các môn |
| No match | No lesson found. | Không tìm thấy bài học nào. |
| Buttons | Add · Added · Move up · Move down · Remove | Thêm · Đã thêm · Đưa lên · Đưa xuống · Bỏ ra |
| Moved | {{lesson}} is now number {{position}}. | {{lesson}} hiện ở vị trí {{position}}. |
| Limit | A path can have up to 30 lessons. | Mỗi lộ trình có tối đa 30 bài. |
| Limit | You can have up to 20 paths. | Bạn có thể tạo tối đa 20 lộ trình. |
| Hint | All lessons here are from one subject. A mix keeps learning fresh. | Các bài ở đây đều thuộc một môn. Xen kẽ nhiều môn sẽ giúp bé học hứng thú hơn. |
| Lessons gone | Some lessons are no longer available and were taken out. | Một số bài không còn nữa và đã được bỏ ra. |
| Give | Who is this path for? | Lộ trình này dành cho bé nào? |
| Replace | {{nickname}} now has “{{name}}”. This path will replace it. | {{nickname}} đang học “{{name}}”. Lộ trình này sẽ thay thế. |
| Delete | Delete “{{name}}”? Your child keeps all stars. | Xóa “{{name}}”? Bé vẫn giữ tất cả các ngôi sao. |
| Unsaved | Leave without saving? | Thoát mà không lưu? |
| Name error | Please enter a name of up to 40 characters, without links. | Vui lòng nhập tên tối đa 40 ký tự, không có đường dẫn. |
| Save error | We couldn't save the path. Please try again. | Chưa lưu được lộ trình. Vui lòng thử lại. |
| Progress | Last 4 weeks | 4 tuần gần đây |
| Progress | 1 day / {{count}} days | {{count}} ngày |
| Progress note | Time in DreamyLearn on all devices, as of their last connection. | Thời gian dùng DreamyLearn trên mọi thiết bị, tính đến lần kết nối gần nhất. |
| Settings, changed | Nunu says goodnight after this much play. A lesson in progress can be finished first. It counts all of your child's devices together. | Nunu sẽ chúc bé ngủ ngon sau khoảng thời gian này. Bé vẫn có thể học xong bài đang làm. Thời gian được tính chung trên mọi thiết bị của bé. |
