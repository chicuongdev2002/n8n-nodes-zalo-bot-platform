# Thông báo chủ động qua Zalo: Gmail, Jira, Google Meet, GitLab

Bot Zalo không chỉ trả lời khi được nhắn. Node **Zalo Bot Platform → Send Message** gửi được tới bất
kỳ `chat_id` nào, nên đặt nó sau trigger nào trong n8n cũng được.

Tất cả nằm trong **một file**: [examples/zalo-notifications.workflow.json](../examples/zalo-notifications.workflow.json).

```
Zalo (/id)      ─┐
Gmail           ─┤
Jira            ─┼─► Config ─► Which source? ─► định dạng theo nguồn ─► Send to Zalo
Calendar (Meet) ─┤
GitLab          ─┘
```

| Nguồn | Báo gì | Bỏ qua |
|---|---|---|
| Zalo | Gõ `/id`, bot trả chat ID của người hoặc nhóm | Mọi tin khác |
| Gmail | 📧 Tiêu đề, người gửi, đoạn trích, link mở mail | Mail đã đọc, không quan trọng, từ noreply/newsletter |
| Jira | 🆕 Issue mới, 📌 bạn được giao, ✏️ đổi trạng thái/người nhận/ưu tiên, 💬📣 comment, được nhắc | Việc do chính bạn làm, sửa mô tả/label |
| Google Meet | ⏰ Nhắc trước giờ họp, kèm giờ, số người, link Meet | Họp đã từ chối, đã huỷ, cả ngày, không có link Meet |
| GitLab | ❌ Pipeline lỗi (kèm job lỗi), ✅ pipeline xanh trên `main`, 🆕🔀👍 MR, 💬📣 comment, 🐞 issue | Pipeline đang chạy, MR/comment của chính bạn |

## Cài đặt

### 1. Import

Trên n8n: **Workflows → Import from File**, chọn `zalo-notifications.workflow.json`.

### 2. Tắt nguồn không dùng

Workflow có 5 trigger. Nguồn nào bạn **không dùng** thì bấm chọn node trigger đó và nhấn **D** (hoặc
chuột phải → *Deactivate*). Trigger bị tắt không cần credential và không chạy.

| Muốn dùng | Giữ bật node |
|---|---|
| Lấy chat ID | **Zalo Bot Platform Trigger** (luôn cần lúc đầu) |
| Gmail | **Gmail Trigger** |
| Jira | **Jira Trigger** |
| Google Meet | **Every minute** và **Upcoming events** |
| GitLab | **GitLab Trigger** |

### 3. Chọn credential cho các node còn bật

| Node | Credential | Ghi chú |
|---|---|---|
| Zalo Bot Platform Trigger, Send to Zalo | **Zalo Bot Platform API** | Bot Token |
| Gmail Trigger | Gmail OAuth2 | |
| Jira Trigger | **Jira SW Cloud API**: email + [API token](https://id.atlassian.com/manage-profile/security/api-tokens) + domain | Tài khoản cần quyền Jira admin để trigger tự tạo webhook |
| Upcoming events | Google Calendar OAuth2 | Mặc định đọc lịch `primary` |
| GitLab Trigger | GitLab: Personal Access Token quyền `api` | Điền **Repository Owner** (group hoặc user) và **Repository Name**. Cần quyền Maintainer |

### 4. Lấy chat ID

Bot chỉ gửi được tới người hoặc nhóm **đã từng nhắn cho bot**.

1. Bật workflow (**Active**).
2. Muốn nhận thông báo riêng: nhắn `/id` cho bot. Muốn báo vào nhóm: trong nhóm gõ `@` chọn bot, rồi
   gõ `/id`.
3. Bot trả lời chat ID, ví dụ `5c1e9a7d3b2f48a6e0d4` (người) hoặc `zgr-…` (nhóm).

### 5. Điền Config

Mở node **Config**:

| Ô | Ý nghĩa | Mặc định |
|---|---|---|
| `ZALO_CHAT_ID` | **Bắt buộc.** Nơi nhận thông báo, dán từ bước 4 | |
| `SKIP_SENDERS` | Gmail: bỏ qua người gửi chứa các chuỗi này | `noreply, no-reply, newsletter` |
| `JIRA_BASE_URL` | Jira: để tạo link issue | `https://your-team.atlassian.net` |
| `MY_ACCOUNT_ID` | Jira: account ID của bạn (cuối URL trang hồ sơ). Để bỏ qua việc của chính bạn, và ghi "Bạn được giao", "Bạn được nhắc" | |
| `REMIND_MINUTES` | Meet: nhắc trước bao nhiêu phút (tối đa 13) | `10` |
| `TIMEZONE` | Meet: múi giờ hiển thị | `Asia/Ho_Chi_Minh` |
| `SUCCESS_BRANCHES` | GitLab: báo cả pipeline xanh trên các nhánh này | `main` |
| `MY_USERNAME` | GitLab: username của bạn, để ghi "bạn là reviewer", "Bạn được nhắc" và bỏ qua việc của chính bạn | |

Lưu workflow. Xong.

## Tuỳ chỉnh bộ lọc

- **Gmail:** node **Gmail Trigger → Filters → Search** dùng cú pháp tìm kiếm của Gmail. Mặc định
  `is:important OR is:starred`. Ví dụ khác: `from:sep@congty.vn`, `label:khach-hang`. Để trống thì báo
  mọi mail chưa đọc.
- **Jira:** node **Jira Trigger → Filter** (JQL). Mặc định `assignee = currentUser() OR reporter = currentUser()`.
  Muốn báo cả dự án vào nhóm thì đổi thành `project = APP`.
- **GitLab:** node **GitLab Trigger → Events**. Bỏ `note` nếu không muốn nhận comment.

## Gửi vào nhiều nơi

- **Cùng tin cho nhiều người hoặc nhóm:** nhân bản node **Send to Zalo**, mỗi bản một chat ID cố định.
- **Mỗi người nhận phần của mình:** giữ bảng `email ↔ chat_id` (Google Sheets hoặc n8n Data Table), tra
  theo người nhận (Jira assignee, reviewer GitLab) rồi gửi tới chat ID tương ứng.

## Lưu ý

- **Mỗi bot chỉ có một webhook.** Nếu bạn có workflow khác cũng dùng Zalo Bot Platform Trigger cho cùng
  bot, chỉ được bật một trong hai. Khi đã lấy chat ID xong, có thể tắt node **Zalo Bot Platform
  Trigger** trong workflow này để nhường webhook.
- **Jira và GitLab cần n8n có HTTPS công khai** để gọi webhook vào. Gmail và Google Calendar chỉ cần n8n
  gọi ra ngoài, nên chạy được cả trên máy cá nhân.
- **Nhắc họp chỉ gửi một lần** cho mỗi cuộc họp, nhưng bộ nhớ này chỉ được lưu khi workflow **đang
  Active**. Bấm *Test workflow* nhiều lần sẽ nhắc lại, điều đó là bình thường.
- Mỗi tin bot gửi trừ vào **hạn mức tin nhắn hằng tháng** của bot. Lọc kỹ để không tốn hạn mức và
  không làm người nhận tắt thông báo.
- Tin dài hơn 2000 ký tự bị cắt (giới hạn của Zalo).
- Muốn được báo khi workflow lỗi: đặt một **Error Workflow** trong Settings của workflow.
