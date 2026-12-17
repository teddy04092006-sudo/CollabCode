# CollabCode
Phòng code và whiteboard cộng tác thời gian thực. / Real-time collaborative IDE and whiteboard.

## Chạy / Run
Node.js 20+
```bash
npm install
npm run dev
```
Mở / Open http://localhost:5173

## CRDT (Yjs)
**VI:** Mỗi client giữ một bản `Y.Doc`. Mỗi thao tác có định danh duy nhất, nên các bản sao nhận đủ cập nhật sẽ hội tụ về cùng kết quả, dù thứ tự đến khác nhau. Nếu hai người ghi cùng một khoá của `Y.Map`, một giá trị được chọn thống nhất.

**EN:** Each client holds a `Y.Doc` replica. Every operation has a unique ID, so replicas that receive all updates converge regardless of delivery order. Concurrent writes to one `Y.Map` key resolve to a single value.

Dữ liệu / Data: `code` (Y.Text), `shapes` (Y.Map), `chat` (Y.Array), `meta` (Y.Map), Awareness (tên, màu, con trỏ / name, color, cursor).

```mermaid
flowchart LR
  A[Client A: Monaco + Board] <-->|Yjs updates + Awareness| S[WebSocket server :4000]
  B[Client B] <-->|Yjs updates + Awareness| S
  S -->|snapshot| D[(server/data/*.json)]
  A -->|REST /api/rooms| S
```

## Giới hạn / Limitations
Không có đăng nhập: ai có link đều sửa được. Chỉ chạy JavaScript. Chỉ dùng cục bộ hoặc mạng tin cậy.
No authentication; anyone with the link can edit. Only JavaScript runs. For local or trusted networks.
