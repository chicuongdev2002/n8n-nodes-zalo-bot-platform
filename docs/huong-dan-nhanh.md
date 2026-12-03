# Hướng dẫn nhanh: bot Zalo đầu tiên trên n8n

Làm trong khoảng 10 phút: cài node, tạo bot, và có một bot trả lời tin nhắn tự động.

## 1. Cài node

Yêu cầu n8n self-host, bản **1.83** trở lên.

Trên n8n vào **Settings → Community Nodes → Install**, nhập:

```
n8n-nodes-zalo-bot-platform
```

Tick đồng ý rồi bấm **Install**. Sau khi cài, gõ "Zalo" trong ô tìm node sẽ thấy
**Zalo Bot Platform** và **Zalo Bot Platform Trigger**.

<details>
<summary>Cài bằng dòng lệnh hoặc Docker</summary>

```bash
cd ~/.n8n/nodes            # Docker: /home/node/.n8n/nodes trong container
npm install n8n-nodes-zalo-bot-platform
# rồi khởi động lại n8n
```

Nếu chạy queue mode (main + worker), phải cài trên **tất cả** container.

</details>

## 2. Tạo bot và lấy token

Làm theo [hướng dẫn tạo bot của Zalo](https://bot.zaloplatforms.com/docs/create-bot/). Sau khi tạo,
Zalo gửi cho bạn **Bot Token** dạng `{bot_id}:{secret_key}`. Giữ token này như mật khẩu.

## 3. Tạo credential

Trên n8n: **Credentials → Add credential → Zalo Bot Platform API**, dán Bot Token, bấm **Save**.
n8n sẽ gọi `getMe` để kiểm tra. Báo lỗi 401 nghĩa là token sai hoặc đã bị đổi.

## 4. Workflow trả lời tự động

1. Thêm node **Zalo Bot Platform Trigger**, chọn credential vừa tạo, Event: `Text Message`.
2. Thêm node **Zalo Bot Platform**:
   - Resource: `Message`, Operation: `Send Message`
   - Chat ID: `{{ $json.message.chat.id }}`
   - Text: `Bạn vừa nhắn: {{ $json.message.text }}`
3. Bấm **Active** để bật workflow, rồi nhắn cho bot trên Zalo.

Không cần tự đăng ký webhook. Khi bật workflow, Trigger tự đăng ký với Zalo và tự kiểm tra
secret token của từng request.

> **Luôn trả lời vào `message.chat.id`.** `message.from.id` là người gửi. Trong nhóm mà trả lời vào
> `from.id` thì tin nhắn sẽ vào inbox riêng của họ chứ không vào nhóm.

## 5. Kiểm tra khi không nhận được tin

Thêm một node **Zalo Bot Platform** → Resource `Webhook` → Operation `Test`, rồi bấm chạy thử.

| Kết quả `outcome` | Ý nghĩa |
|---|---|
| `webhook.ok` | Zalo gọi tới n8n được |
| `webhook.http.403` | Bị Cloudflare/WAF chặn, xem [cấu hình Cloudflare](troubleshooting.md#cloudflare) |
| `webhook.http.404` | Workflow chưa bật, hoặc URL đã đổi |
| `webhook.err.tls` / `webhook.err.unreachable` | Lỗi chứng chỉ, hoặc server không truy cập được từ Internet |

## Tiếp theo

- **Gửi ảnh, file, voice:** chọn Operation tương ứng. Có thể gửi bằng URL công khai, hoặc chọn
  Input Source = `Binary File` để gửi file từ node trước (HTTP Request, Google Drive...).
- **Hiện "đang soạn tin":** dùng `Send Chat Action` với `typing` trước bước chạy lâu (AI Agent).
- **Chữ đậm, màu, danh sách:** trong Send Message mở **Options → Parse Mode** (`markdown`/`html`)
  hoặc **Text Styles**.
- **Bot trong nhóm, bộ nhớ AI Agent:** xem [Chat riêng và nhóm](huong-dan-chat.md).
- **Thông báo Gmail, Jira, Google Meet, GitLab vào Zalo:** xem [Thông báo chủ động](thong-bao-chu-dong.md).
- **Ví dụ import được:** thư mục [examples](../examples).
- **Toàn bộ tham số và giới hạn:** [API reference](api-reference.md) (tiếng Anh).
