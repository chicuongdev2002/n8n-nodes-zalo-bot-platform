# Thông báo chủ động qua Zalo: Gmail, Jira, Google Meet, GitLab

Bot Zalo không chỉ trả lời khi được nhắn. Node **Zalo Bot Platform → Send Message** gửi được tới bất
kỳ `chat_id` nào, nên đặt nó sau trigger nào trong n8n cũng được. Hướng dẫn này dùng 5 workflow có sẵn
trong thư mục [examples](../examples):

| File | Nguồn | Báo gì |
|---|---|---|
| [notify-get-chat-id](../examples/notify-get-chat-id.workflow.json) | Zalo | Gõ `/id`, bot trả chat ID để điền cấu hình |
| [notify-gmail](../examples/notify-gmail.workflow.json) | Gmail | Mail mới quan trọng hoặc gắn sao, chưa đọc |
| [notify-jira](../examples/notify-jira.workflow.json) | Jira Cloud | Issue mới, đổi trạng thái/người nhận/độ ưu tiên, comment, được nhắc tên |
| [notify-google-meet](../examples/notify-google-meet.workflow.json) | Google Calendar | Nhắc trước giờ họp có link Meet (mặc định 10 phút) |
| [notify-gitlab](../examples/notify-gitlab.workflow.json) | GitLab | Pipeline lỗi, pipeline xanh trên `main`, MR mới/merge/approve, comment, issue mới |

```
Gmail / Jira / Calendar / GitLab ─► Config (chat ID, tuỳ chọn) ─► Code: lọc + định dạng ─► Zalo: Send Message
```

## Bước 0. Lấy chat ID

Bot chỉ gửi được tới người hoặc nhóm **đã từng nhắn cho bot**, vì phải biết `chat_id`.

1. Import `notify-get-chat-id.workflow.json`, chọn credential **Zalo Bot Platform API**, bật workflow.
2. Muốn nhận thông báo riêng: nhắn `/id` cho bot. Muốn báo vào nhóm: trong nhóm gõ `@` chọn bot rồi gõ `/id`.
3. Bot trả lời chat ID, ví dụ `5c1e9a7d3b2f48a6e0d4` (người) hoặc `zgr-…` (nhóm).
4. **Tắt workflow này** sau khi lấy xong. Mỗi bot chỉ có một webhook: nếu bạn có workflow khác dùng
   Zalo Bot Platform Trigger cho cùng bot, bật cái này sẽ chiếm webhook của cái kia.

Mọi workflow thông báo đều có node **Config**: dán chat ID vào ô `ZALO_CHAT_ID`.

## Gmail

1. Import `notify-gmail.workflow.json`. Ở **Gmail Trigger** tạo credential Gmail (OAuth2).
2. Mặc định chỉ báo mail **chưa đọc** khớp `is:important OR is:starred`. Sửa ô **Filters → Search**
   theo cú pháp tìm kiếm của Gmail, ví dụ `from:sep@congty.vn`, `label:khach-hang`, hoặc để trống để
   báo mọi mail.
3. Trong **Config**, `SKIP_SENDERS` là danh sách bỏ qua, cách nhau bằng dấu phẩy (mặc định
   `noreply, no-reply, newsletter`).
4. Trigger kiểm tra mỗi phút. Bật workflow.

## Jira (Cloud)

1. Tạo API token tại https://id.atlassian.com/manage-profile/security/api-tokens.
2. Import `notify-jira.workflow.json`. Ở **Jira Trigger** tạo credential **Jira SW Cloud API**
   (email + API token + domain). Trigger tự đăng ký webhook với Jira khi bạn bật workflow, nên tài
   khoản cần quyền **Jira admin**. Không có quyền admin thì nhờ admin tạo webhook trỏ về URL của trigger.
3. Ô **Filter** (JQL) mặc định `assignee = currentUser() OR reporter = currentUser()`. Đổi thành
   `project = APP` nếu muốn báo cả dự án cho nhóm.
4. Trong **Config**:
   - `JIRA_BASE_URL`: ví dụ `https://congty.atlassian.net`, dùng để tạo link issue.
   - `MY_ACCOUNT_ID`: account ID của bạn (mở hồ sơ Jira, phần cuối URL). Có giá trị này thì bot
     **bỏ qua việc do chính bạn làm**, và ghi rõ "Bạn được giao" / "Bạn được nhắc".
5. Chỉ báo khi **trạng thái, người nhận hoặc độ ưu tiên** thay đổi. Sửa mô tả hay label không báo.

## Google Meet

Google Meet không có trigger riêng. Cuộc họp nằm trong Google Calendar, nên workflow đọc lịch mỗi phút
và nhắc những sự kiện có link Meet sắp bắt đầu.

1. Import `notify-google-meet.workflow.json`. Ở node **Upcoming events** tạo credential Google Calendar
   (OAuth2). Mặc định đọc lịch `primary` của bạn.
2. Trong **Config**: `REMIND_MINUTES` (mặc định `10`), `TIMEZONE` (mặc định `Asia/Ho_Chi_Minh`).
3. **Phải bật workflow** (Active). Bộ nhớ "đã nhắc rồi" chỉ được lưu khi workflow chạy thật, nên bấm
   *Test workflow* nhiều lần sẽ nhắc lại cùng một cuộc họp. Đó là điều bình thường.
4. Bỏ qua: cuộc họp bạn đã từ chối, sự kiện bị huỷ, sự kiện cả ngày, sự kiện không có link Meet.

## GitLab

1. Tạo Personal Access Token với quyền `api` (GitLab → Preferences → Access Tokens). Tài khoản cần
   quyền **Maintainer** trên project để trigger tự tạo webhook.
2. Import `notify-gitlab.workflow.json`. Ở **GitLab Trigger** tạo credential GitLab (server mặc định
   `https://gitlab.com`, GitLab tự host thì đổi URL), điền **Repository Owner** (group hoặc user) và
   **Repository Name**.
3. Trong **Config**:
   - `SUCCESS_BRANCHES`: báo cả khi pipeline **xanh** trên các nhánh này (mặc định `main`). Nhánh khác
     chỉ báo khi lỗi.
   - `MY_USERNAME`: username GitLab của bạn. Có giá trị này thì bot ghi "bạn là reviewer" / "Bạn được
     nhắc", và bỏ qua MR, comment do chính bạn tạo.
4. GitLab gửi sự kiện pipeline ở mọi trạng thái (pending, running…). Workflow chỉ giữ `failed`, và
   `success` trên các nhánh trong `SUCCESS_BRANCHES`.

## Gửi vào nhiều nơi

- **Cùng một tin cho nhiều người hoặc nhóm:** nhân bản node **Send to Zalo**, mỗi node một chat ID.
- **Mỗi người nhận phần của mình:** giữ một bảng `email ↔ chat_id` (Google Sheets hoặc n8n Data
  Table), tra theo người nhận (Jira assignee, reviewer GitLab) rồi gửi tới chat ID tương ứng.
- **n8n không có HTTPS công khai:** Jira và GitLab cần gọi được webhook của n8n. Gmail và Google
  Calendar chỉ cần n8n gọi ra ngoài, nên chạy được cả trên máy cá nhân.

## Lưu ý

- Mỗi tin bot gửi đều trừ vào **hạn mức tin nhắn hằng tháng** của bot. Lọc kỹ (chỉ mail quan trọng,
  chỉ pipeline lỗi) để không vừa tốn hạn mức vừa làm người nhận tắt thông báo.
- Tin dài hơn 2000 ký tự sẽ bị cắt (giới hạn của Zalo).
- Lỗi gửi (sai chat ID, bot bị chặn) hiện trong execution của n8n. Muốn được báo khi workflow lỗi thì
  đặt một **Error Workflow** trong Settings của workflow.
