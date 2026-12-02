import type { LegalContent } from '../types';

export const vi: LegalContent = {
  privacy: {
    title: 'Chính sách bảo mật',
    description:
      'StaffMock thu thập dữ liệu cá nhân nào, để làm gì, nhà cung cấp nào xử lý, lưu trong bao lâu và cách bạn truy cập hoặc xóa dữ liệu.',
    body: `
Chính sách này giải thích {name} thu thập dữ liệu gì khi bạn sử dụng {url}, vì sao, và bạn có những quyền gì. {name} do {operator} vận hành ("chúng tôi"). Liên hệ: [{email}](mailto:{email}).

## Dữ liệu chúng tôi thu thập

- **Dữ liệu tài khoản:** họ tên và địa chỉ email. Bạn đăng nhập bằng Google, nên chúng tôi nhận thông tin hồ sơ cơ bản (họ tên và địa chỉ email) từ Google. Chúng tôi không bao giờ thấy hoặc lưu mật khẩu Google của bạn.
- **CV:** file PDF bạn tải lên, phần văn bản trích từ file, kết quả phân tích và lộ trình ôn tập được tạo từ đó.
- **Mô tả công việc:** văn bản hoặc file PDF bạn thêm khi chuẩn bị buổi phỏng vấn, và kết quả so khớp với CV.
- **Dữ liệu phỏng vấn:** câu hỏi, câu trả lời của bạn (gõ chữ, hoặc chuyển từ giọng nói thành văn bản), gợi ý bạn đã yêu cầu, điểm và nhận xét.
- **Câu hỏi đã lưu:** các câu bạn lưu, kèm câu trả lời, ghi chú và trạng thái ôn tập.
- **Dữ liệu thanh toán:** gói, số lượt đã dùng, đơn hàng, số tiền và trạng thái thanh toán. Chúng tôi không nhận và không lưu thông tin tài khoản ngân hàng hay thẻ của bạn.
- **Dữ liệu kỹ thuật:** cookie phiên đăng nhập, ngôn ngữ bạn chọn, và nhật ký máy chủ (địa chỉ IP, trình duyệt, thời điểm truy cập) phục vụ bảo mật và xử lý sự cố.

## Giọng nói

Khi bạn trả lời bằng giọng nói, giọng nói được chuyển thành văn bản theo một trong hai cách, tùy trình duyệt của bạn và cấu hình của dịch vụ:

- **Trên trình duyệt:** việc nhận dạng giọng nói do tính năng có sẵn của trình duyệt thực hiện; trình duyệt có thể gửi âm thanh tới nhà phát triển trình duyệt (ví dụ Google với Chrome) theo chính sách bảo mật riêng của họ. {name} chỉ nhận phần văn bản kết quả.
- **Bằng ghi âm:** câu trả lời của bạn được ghi âm (tối đa 3 phút mỗi lần) và gửi qua máy chủ của chúng tôi tới nhà cung cấp AI (Google Gemini) để chuyển thành văn bản. Ô trả lời sẽ cho bạn biết khi câu trả lời đang được ghi âm.

Trong cả hai trường hợp, {name} chỉ lưu phần văn bản kết quả, không lưu âm thanh.

## Mục đích sử dụng

- Cung cấp dịch vụ: phân tích CV, tổ chức phỏng vấn thử, tạo gợi ý và nhận xét, hiển thị lịch sử của bạn.
- Quản lý gói, giới hạn lượt dùng và thanh toán.
- Bảo vệ dịch vụ, ngăn lạm dụng và khắc phục lỗi.
- Liên hệ với bạn về tài khoản hoặc yêu cầu bạn đã gửi.

Chúng tôi không bán dữ liệu cá nhân của bạn và không dùng dữ liệu đó cho quảng cáo.

## Xử lý bằng AI

Để phân tích CV và mô tả công việc, thực hiện phỏng vấn và viết nhận xét, chúng tôi gửi phần văn bản liên quan (nội dung CV, mô tả công việc, câu hỏi phỏng vấn và câu trả lời của bạn) tới nhà cung cấp mô hình AI bên thứ ba. Vui lòng không đưa vào CV hay câu trả lời những thông tin bạn không muốn được xử lý theo cách này, chẳng hạn số giấy tờ tùy thân hoặc thông tin mật của công ty.

Kết quả do AI tạo ra có thể không chính xác. Điểm và nhận xét chỉ phục vụ mục đích luyện tập.

## Nhà cung cấp dịch vụ

| Nhà cung cấp | Mục đích |
|---|---|
| Supabase | Xác thực, cơ sở dữ liệu và lưu trữ file CV |
| Google (Gemini API) | Phân tích, phỏng vấn, gợi ý và nhận xét bằng AI; chuyển câu trả lời ghi âm thành văn bản |
| Một nhà cung cấp AI dự phòng tương thích OpenAI | Chỉ dùng khi nhà cung cấp AI chính gặp sự cố |
| Google (Đăng nhập bằng Google) | Đăng nhập, không bắt buộc, khi tính năng được bật |
| PayOS | Xử lý thanh toán chuyển khoản |
| Vercel | Lưu trữ và vận hành website |

Các nhà cung cấp này có thể xử lý dữ liệu ở ngoài quốc gia của bạn.

## Cookie

Chúng tôi chỉ dùng các cookie cần thiết để vận hành dịch vụ: cookie phiên giữ trạng thái đăng nhập và cookie ghi nhớ ngôn ngữ. Chúng tôi không dùng cookie quảng cáo hay công cụ phân tích của bên thứ ba.

## Thời gian lưu trữ

Chúng tôi lưu dữ liệu trong suốt thời gian tài khoản của bạn tồn tại. Bạn có thể tự xóa từng buổi phỏng vấn và từng câu hỏi đã lưu. Khi tài khoản bị xóa, chúng tôi xóa hồ sơ, file CV, các buổi phỏng vấn, câu hỏi đã lưu và đơn hàng của bạn. Nhật ký máy chủ và bản sao lưu do nhà cung cấp nắm giữ sẽ hết hạn theo lịch của họ.

## Quyền của bạn

Bạn có thể yêu cầu truy cập, chỉnh sửa, xuất hoặc xóa dữ liệu, hoặc xóa tài khoản, bằng cách gửi email tới [{email}](mailto:{email}) từ địa chỉ đã đăng ký tài khoản.

## Trẻ em

{name} không dành cho người dưới 16 tuổi.

## Thay đổi

Chúng tôi có thể cập nhật chính sách này. Ngày ở đầu trang là ngày của phiên bản mới nhất; thay đổi quan trọng sẽ được thông báo trên website.
`,
  },
  terms: {
    title: 'Điều khoản sử dụng',
    description:
      'Quy định khi sử dụng StaffMock: tài khoản, hành vi được phép, gói và thanh toán, nội dung do AI tạo, quyền sở hữu nội dung và trách nhiệm.',
    body: `
Các điều khoản này áp dụng khi bạn sử dụng {name} tại {url}, do {operator} vận hành ("chúng tôi"). Khi tạo tài khoản hoặc sử dụng dịch vụ, bạn đồng ý với các điều khoản này. Liên hệ: [{email}](mailto:{email}).

## Dịch vụ

{name} giúp lập trình viên chuẩn bị phỏng vấn kỹ thuật: ngân hàng câu hỏi kèm hướng dẫn trả lời, phân tích CV, phỏng vấn thử với người phỏng vấn AI, gợi ý, nhận xét và lịch sử tiến bộ.

## Tài khoản

- Cung cấp thông tin chính xác và bảo vệ tài khoản Google bạn dùng để đăng nhập. Bạn chịu trách nhiệm về hoạt động trên tài khoản của mình.
- Mỗi tài khoản chỉ dành cho một người. Không chia sẻ hoặc bán lại tài khoản.
- Bạn phải từ 16 tuổi trở lên.

## Hành vi không được phép

Bạn đồng ý không:

- sao chép, thu thập tự động hoặc phát tán hàng loạt nội dung của dịch vụ;
- tìm cách vượt giới hạn lượt dùng, truy cập dữ liệu của người khác hoặc gây gián đoạn dịch vụ;
- dùng dịch vụ để tạo nội dung trái pháp luật, gây hại hoặc vi phạm quyền của người khác;
- tải lên nội dung bạn không có quyền tải lên, kể cả tài liệu mật của công ty.

Chúng tôi có thể khóa hoặc xóa tài khoản vi phạm các điều khoản này.

## Nội dung do AI tạo

Câu hỏi phỏng vấn, gợi ý, điểm, nhận xét và phân tích CV do mô hình AI tạo ra, có thể không chính xác hoặc không đầy đủ. Đây là tài liệu luyện tập, không phải tư vấn chuyên môn và không phải dự đoán hay cam kết về kết quả tuyển dụng.

## Gói và thanh toán

Gói trả phí được bán theo từng kỳ, không tự gia hạn, và tuân theo Chính sách thanh toán và hoàn tiền. Quyền lợi và giá của gói có thể thay đổi; thay đổi không ảnh hưởng tới kỳ bạn đã thanh toán.

## Nội dung của bạn

Bạn giữ quyền sở hữu đối với CV, mô tả công việc và câu trả lời của mình. Bạn cho phép chúng tôi lưu trữ và xử lý các nội dung đó, kể cả gửi tới nhà cung cấp AI, chỉ nhằm cung cấp dịch vụ cho bạn như mô tả trong Chính sách bảo mật.

## Nội dung của chúng tôi

Tên, logo, phần mềm và nội dung gốc của {name} thuộc về chúng tôi. Câu hỏi lấy từ nguồn bên thứ ba vẫn thuộc về tác giả của chúng và được ghi nguồn tại trang Bản quyền và nguồn nội dung.

## Tính sẵn sàng

Dịch vụ được cung cấp "nguyên trạng". Chúng tôi cố gắng duy trì hoạt động nhưng không cam kết dịch vụ không gián đoạn hoặc không có lỗi; tính năng có thể thay đổi.

## Giới hạn trách nhiệm

Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm về thiệt hại gián tiếp hoặc hệ quả, kể cả việc mất cơ hội việc làm. Tổng trách nhiệm của chúng tôi cho một khiếu nại được giới hạn ở số tiền bạn đã trả cho chúng tôi trong ba tháng trước khiếu nại đó.

## Chấm dứt

Bạn có thể ngừng sử dụng dịch vụ bất cứ lúc nào và yêu cầu chúng tôi xóa tài khoản. Chúng tôi có thể tạm ngừng hoặc chấm dứt quyền truy cập khi có vi phạm các điều khoản này.

## Luật áp dụng

Các điều khoản này được điều chỉnh bởi pháp luật Việt Nam.

## Thay đổi

Chúng tôi có thể cập nhật các điều khoản này. Việc tiếp tục sử dụng dịch vụ sau khi thay đổi có nghĩa là bạn chấp nhận phiên bản mới.
`,
  },
  refund: {
    title: 'Chính sách thanh toán và hoàn tiền',
    description: 'Cách tính phí các gói StaffMock, cách thanh toán chuyển khoản hoạt động và khi nào được hoàn tiền.',
    body: `
Chính sách này áp dụng cho các gói trả phí trên {name}. Thắc mắc: [{email}](mailto:{email}).

## Cách tính phí

- Giá tính bằng đồng Việt Nam (VND) và được hiển thị tại trang Bảng giá.
- Mỗi lần thanh toán mua **một kỳ**: 30 ngày với gói tháng, 365 ngày với gói năm.
- Gói **không tự gia hạn**. Hết kỳ, tài khoản trở về gói miễn phí nếu bạn không mua kỳ tiếp theo.
- Số buổi phỏng vấn và lượt phân tích CV được cấp lại mỗi 30 ngày với gói trả phí và mỗi tháng dương lịch với gói miễn phí. Lượt chưa dùng không được cộng dồn.
- Mua lại đúng gói đang dùng thì kỳ mới nối tiếp sau kỳ hiện tại. Mua gói khác thì gói mới bắt đầu ngay với số lượt mới, số lượt còn lại của gói cũ sẽ mất.

## Thanh toán

Thanh toán bằng chuyển khoản ngân hàng qua PayOS, bằng cách quét mã QR. Link thanh toán có hiệu lực 15 phút. Gói được kích hoạt khi chúng tôi nhận đủ số tiền. Chúng tôi không nhận và không lưu thông tin ngân hàng của bạn.

Nếu bạn chuyển thiếu so với số tiền của đơn, gói sẽ không được kích hoạt; hãy liên hệ kèm mã đơn hàng để chúng tôi xử lý.

## Hoàn tiền

**Khoản thanh toán không được hoàn lại sau khi gói đã kích hoạt**, kể cả khi bạn không dùng hết lượt hoặc đổi gói trước khi hết kỳ.

Chúng tôi sẽ hoàn tiền, hoặc sửa lại đơn hàng theo lựa chọn của bạn, khi lỗi thuộc về phía chúng tôi:

- bạn đã thanh toán nhưng gói không được kích hoạt;
- bạn bị trừ tiền nhiều hơn một lần cho cùng một đơn;
- lỗi hệ thống của chúng tôi khiến gói đã mua không sử dụng được trong phần lớn thời gian của kỳ.

## Cách yêu cầu

Gửi email tới [{email}](mailto:{email}) từ địa chỉ đã đăng ký tài khoản, kèm mã đơn hàng và biên lai chuyển khoản. Chúng tôi sẽ xem xét và trả lời qua email. Khoản hoàn được chuyển khoản về tài khoản đã thanh toán.
`,
  },
  sources: {
    title: 'Bản quyền và nguồn nội dung',
    description:
      'Câu hỏi phỏng vấn trên StaffMock đến từ đâu, mỗi nguồn được cấp phép và ghi nguồn thế nào, và cách yêu cầu gỡ nội dung.',
    body: `
Ngân hàng câu hỏi của {name} gồm các câu được viết riêng cho {name} và các câu thu thập từ những kho mã công khai. Mỗi câu lấy từ nguồn bên ngoài đều có liên kết tới nguồn ngay trên trang của câu đó.

## Nguồn

| Nguồn | Tác giả | Giấy phép | Dùng cho |
|---|---|---|---|
| [reactjs-interview-questions](https://github.com/sudheerj/reactjs-interview-questions) | Sudheer Jonna | MIT | Câu hỏi và đáp án React |
| [javascript-interview-questions](https://github.com/sudheerj/javascript-interview-questions) | Sudheer Jonna | Không công bố file giấy phép | Câu hỏi và đáp án JavaScript |
| [angular-interview-questions](https://github.com/sudheerj/angular-interview-questions) | Sudheer Jonna | Không công bố file giấy phép | Câu hỏi và đáp án Angular |
| [vuejs-interview-questions](https://github.com/sudheerj/vuejs-interview-questions) | Sudheer Jonna | Không công bố file giấy phép | Câu hỏi và đáp án Vue |
| [system-design-primer](https://github.com/donnemartin/system-design-primer) | Donne Martin | CC BY 4.0 | Bài tập thiết kế hệ thống |
| [developer-roadmap](https://github.com/nilbuild/developer-roadmap) (roadmap.sh) | Kamran Ahmed | Tác giả giữ toàn quyền | Tóm tắt chủ đề backend và thiết kế hệ thống |
| {name} | {name} | - | Câu hỏi tạo bằng AI và được rà soát cho {name} |

Nội dung từ các nguồn này có thể đã được rút gọn, định dạng lại hoặc phân loại. Bản quyền của nội dung bên thứ ba thuộc về tác giả; {name} không tuyên bố quyền sở hữu đối với nội dung đó. Nhãn hiệu và tên sản phẩm được nhắc trong câu hỏi thuộc về chủ sở hữu của chúng.

## Yêu cầu gỡ hoặc chỉnh sửa

Nếu bạn là tác giả hoặc chủ sở hữu quyền của nội dung đang hiển thị trên {name} và muốn gỡ, chỉnh sửa hoặc ghi nguồn theo cách khác, hãy gửi email tới [{email}](mailto:{email}) kèm:

- địa chỉ (URL) của trang hoặc các trang trên {name};
- tác phẩm gốc và nơi tác phẩm được công bố;
- tên của bạn và mối liên hệ của bạn với tác phẩm.

Chúng tôi gỡ hoặc chỉnh sửa nội dung sau khi xác minh yêu cầu và xác nhận qua email.

## Sử dụng nội dung của {name}

Tên, logo, phần mềm và các câu hỏi viết riêng cho {name} thuộc về {name}. Bạn có thể dẫn liên kết tới bất kỳ trang nào. Không được sao chép hàng loạt ngân hàng câu hỏi.
`,
  },
  about: {
    title: 'Giới thiệu và liên hệ',
    description: 'StaffMock là gì, ai vận hành, và cách liên hệ về hỗ trợ, thanh toán, quyền riêng tư hoặc nội dung.',
    body: `
## Về {name}

{name} là nền tảng phỏng vấn thử với AI dành cho lập trình viên. Bạn có thể ôn câu hỏi phỏng vấn thật kèm hướng dẫn trả lời, nhận lộ trình chuẩn bị từ CV, luyện phỏng vấn có tính giờ với AI Tech Lead bằng giọng nói hoặc văn bản, và xem nhận xét có chấm điểm.

{name} do {operator} xây dựng và vận hành.

## Liên hệ

Email: [{email}](mailto:{email})

Hãy viết cho chúng tôi về:

- **Hỗ trợ:** sự cố với tài khoản, buổi phỏng vấn hoặc phân tích CV.
- **Thanh toán:** đơn đã trả tiền nhưng chưa kích hoạt, hoặc yêu cầu hoàn tiền. Vui lòng kèm mã đơn hàng.
- **Quyền riêng tư:** truy cập, chỉnh sửa hoặc xóa dữ liệu hay tài khoản.
- **Nội dung:** đáp án sai trong ngân hàng câu hỏi, hoặc yêu cầu gỡ hay ghi nguồn nội dung.
`,
  },
};
