export interface ZodiacSign {
  name: string
  symbol: string
  element: 'Lửa' | 'Đất' | 'Khí' | 'Nước'
  startsAt: number
  trait: string
  reflection: string
}

export const zodiacSigns: ZodiacSign[] = [
  { name: 'Bảo Bình', symbol: '♒', element: 'Khí', startsAt: 120, trait: 'Độc lập, giàu ý tưởng', reflection: 'Tình yêu lớn lên khi cả hai vừa có không gian riêng, vừa tò mò về thế giới của nhau.' },
  { name: 'Song Ngư', symbol: '♓', element: 'Nước', startsAt: 219, trait: 'Nhạy cảm, giàu tưởng tượng', reflection: 'Sự dịu dàng và những điều nhỏ được nói ra giúp hai bạn hiểu nhau hơn.' },
  { name: 'Bạch Dương', symbol: '♈', element: 'Lửa', startsAt: 321, trait: 'Nhiệt tình, thẳng thắn', reflection: 'Một lời rủ rê chân thành có thể biến ngày bình thường thành kỷ niệm.' },
  { name: 'Kim Ngưu', symbol: '♉', element: 'Đất', startsAt: 420, trait: 'Kiên nhẫn, yêu sự ổn định', reflection: 'Những thói quen ấm áp và sự quan tâm đều đặn thường rất có ý nghĩa.' },
  { name: 'Song Tử', symbol: '♊', element: 'Khí', startsAt: 521, trait: 'Linh hoạt, thích trò chuyện', reflection: 'Một câu hỏi mới có thể mở ra cuộc trò chuyện vui hơn cả hai dự tính.' },
  { name: 'Cự Giải', symbol: '♋', element: 'Nước', startsAt: 621, trait: 'Quan tâm, coi trọng mái ấm', reflection: 'Cảm giác được lắng nghe đôi khi là món quà ngọt ngào nhất.' },
  { name: 'Sư Tử', symbol: '♌', element: 'Lửa', startsAt: 723, trait: 'Ấm áp, hào phóng', reflection: 'Hãy dành cho nhau lời ghi nhận cụ thể về điều bạn trân trọng.' },
  { name: 'Xử Nữ', symbol: '♍', element: 'Đất', startsAt: 823, trait: 'Tinh tế, thực tế', reflection: 'Một cử chỉ nhỏ đúng lúc có thể nói thay nhiều điều.' },
  { name: 'Thiên Bình', symbol: '♎', element: 'Khí', startsAt: 923, trait: 'Hài hòa, biết cân nhắc', reflection: 'Cùng chọn một điều cả hai đều thích sẽ làm ngày hôm nay nhẹ nhàng hơn.' },
  { name: 'Bọ Cạp', symbol: '♏', element: 'Nước', startsAt: 1023, trait: 'Sâu sắc, chân thành', reflection: 'Một cuộc trò chuyện không vội vàng có thể tạo thêm sự tin cậy.' },
  { name: 'Nhân Mã', symbol: '♐', element: 'Lửa', startsAt: 1122, trait: 'Lạc quan, ham khám phá', reflection: 'Một trải nghiệm mới vừa sức sẽ giúp hai bạn có thêm chuyện để kể.' },
  { name: 'Ma Kết', symbol: '♑', element: 'Đất', startsAt: 1222, trait: 'Bền bỉ, có trách nhiệm', reflection: 'Kế hoạch chung sẽ vui hơn khi vẫn chừa chỗ cho sự ngẫu hứng.' },
]

export function getZodiacSign(birthDate: string | null): ZodiacSign | null {
  if (!birthDate) return null
  const [, monthText, dayText] = birthDate.match(/^(\d{4})-(\d{2})-(\d{2})$/) ?? []
  const month = Number(monthText)
  const day = Number(dayText)
  if (!month || !day) return null
  const dateKey = month * 100 + day
  return [...zodiacSigns].reverse().find((sign) => dateKey >= sign.startsAt) ?? zodiacSigns.at(-1) ?? null
}

const dailyReflections = [
  'Chủ động hỏi thăm sẽ giúp cuộc trò chuyện bắt đầu thật tự nhiên.',
  'Hôm nay hợp để cùng hoàn thành một việc nhỏ mà cả hai đã hẹn.',
  'Đừng ngại nói rõ điều khiến bạn vui; người kia sẽ dễ đồng hành hơn.',
  'Một khoảng nghỉ cùng nhau có thể giúp cả hai nạp lại năng lượng.',
  'Hãy thử lắng nghe hết câu chuyện trước khi đưa ra lời khuyên.',
  'Chọn một điều đơn giản để biết ơn nhau trong ngày hôm nay.',
  'Một kế hoạch linh hoạt sẽ dễ chịu hơn lịch trình quá kín.',
  'Nếu có điều chưa thống nhất, hỏi thêm một câu sẽ tốt hơn đoán ý.',
  'Âm nhạc, món ăn quen thuộc hoặc một kỷ niệm đẹp có thể kéo hai bạn lại gần.',
  'Dành vài phút không màn hình để thật sự chú ý đến nhau.',
  'Sự hài hước sẽ phát huy tác dụng khi đi cùng sự tinh tế.',
  'Hãy chia sẻ một mong muốn nhỏ thay vì chờ người kia tự nhận ra.',
]

export function getDailyReflection(sign: ZodiacSign, today = new Date()): string {
  const dayNumber = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86_400_000)
  const signIndex = zodiacSigns.findIndex((candidate) => candidate.name === sign.name)
  return dailyReflections[(dayNumber + signIndex * 7) % dailyReflections.length] ?? dailyReflections[0]!
}

export function getCompatibility(first: ZodiacSign, second: ZodiacSign): string {
  if (first.element === second.element) {
    return `Cùng thuộc nhóm ${first.element.toLowerCase()}, hai bạn có thể dễ đồng điệu ở một số sở thích. Thử chủ động thay phiên chọn hoạt động để tạo thêm màu sắc.`
  }
  const elements = new Set([first.element, second.element])
  if (elements.has('Lửa') && elements.has('Khí')) {
    return 'Sự nhiệt tình và nhiều ý tưởng có thể tiếp sức cho nhau. Nhớ chừa khoảng lặng để cả hai cùng theo kịp nhịp vui.'
  }
  if (elements.has('Đất') && elements.has('Nước')) {
    return 'Sự ổn định và quan tâm có thể bổ sung cho nhau. Nói rõ mong muốn sẽ giúp mỗi người cảm thấy an tâm.'
  }
  return 'Hai sắc thái khác nhau có thể mở ra góc nhìn mới. Hãy hỏi nhau điều gì khiến mỗi người cảm thấy được quan tâm.'
}

export const tarotCards = [
  ['Kẻ Lữ Hành', 'Thử một điều mới với tâm thế nhẹ nhàng; không cần phải biết trước mọi câu trả lời.'],
  ['Nhà Ảo Thuật', 'Hai bạn có thể biến một ý tưởng nhỏ thành khoảnh khắc đáng nhớ bằng cách cùng bắt tay vào làm.'],
  ['Nữ Tư Tế', 'Dành thời gian lắng nghe cảm xúc của mình trước khi quyết định điều gì.'],
  ['Hoàng Hậu', 'Chăm sóc nhau bằng những việc thiết thực và dịu dàng.'],
  ['Hoàng Đế', 'Một kế hoạch rõ ràng có thể giúp cả hai thoải mái tận hưởng thời gian bên nhau.'],
  ['Người Đồng Hành', 'Chọn điều phù hợp với cả hai bằng một cuộc trò chuyện cởi mở.'],
  ['Cỗ Xe', 'Cùng đặt một mục tiêu nhỏ và tiến về phía trước theo nhịp của hai bạn.'],
  ['Sức Mạnh', 'Sự kiên nhẫn và tử tế thường giúp xử lý khác biệt tốt hơn tranh thắng thua.'],
  ['Ẩn Sĩ', 'Một chút không gian riêng cũng có thể làm cuộc gặp tiếp theo thêm thú vị.'],
  ['Bánh Xe', 'Đón nhận thay đổi nhỏ như một cơ hội thử trải nghiệm mới.'],
  ['Công Lý', 'Nói rõ điều mỗi người cần và lắng nghe câu trả lời một cách công bằng.'],
  ['Người Treo Ngược', 'Thử nhìn tình huống từ góc độ của người kia trước khi kết luận.'],
  ['Chuyển Hóa', 'Một thói quen cũ có thể nhường chỗ cho cách quan tâm phù hợp hơn.'],
  ['Tiết Chế', 'Giữ nhịp cân bằng giữa việc cùng nhau và thời gian dành cho bản thân.'],
  ['Cám Dỗ', 'Tạm rời màn hình và chọn một niềm vui giản dị ngoài đời thực.'],
  ['Tòa Tháp', 'Nếu kế hoạch đổi khác, hai bạn vẫn có thể chọn lại cùng nhau.'],
  ['Ngôi Sao', 'Nhắc nhau về điều cả hai đang mong đợi, dù đó chỉ là một kế hoạch nhỏ.'],
  ['Mặt Trăng', 'Khi chưa chắc về ý của nhau, hãy hỏi trực tiếp thay vì tự đoán.'],
  ['Mặt Trời', 'Tạo một khoảnh khắc vui vẻ và ghi nhớ điều đã làm hai bạn bật cười.'],
  ['Tiếng Gọi', 'Nhìn lại một kỷ niệm đẹp để thấy hành trình của hai bạn đã thay đổi ra sao.'],
  ['Thế Giới', 'Ăn mừng một việc nhỏ vừa hoàn thành cùng nhau.'],
  ['Hai Chiếc Cốc', 'Một lời cảm ơn chân thành có thể làm ngày của người kia sáng hơn.'],
] as const

export interface QuizQuestion {
  prompt: string
  answers: [string, string, string]
}

export const quizQuestions: QuizQuestion[] = [
  { prompt: 'Một buổi hẹn rảnh rỗi lý tưởng là gì?', answers: ['Ở nhà xem phim', 'Thử quán mới', 'Đi dạo ngoài trời'] },
  { prompt: 'Món quà nhỏ nào dễ làm bạn vui?', answers: ['Món ăn yêu thích', 'Một tấm ảnh/kỷ niệm', 'Một lời nhắn viết tay'] },
  { prompt: 'Nếu có một ngày trống, bạn muốn dành cho điều gì?', answers: ['Nghỉ ngơi thật chậm', 'Khám phá một nơi mới', 'Gặp gỡ bạn bè'] },
  { prompt: 'Khi cần được quan tâm, bạn thích điều gì nhất?', answers: ['Được lắng nghe', 'Được giúp một việc', 'Được ôm hoặc nắm tay'] },
  { prompt: 'Hai bạn nên thử hoạt động nào tiếp theo?', answers: ['Nấu một món mới', 'Chụp ảnh cùng nhau', 'Học một điều mới'] },
  { prompt: 'Kỷ niệm nào bạn muốn tạo thêm?', answers: ['Một chuyến đi ngắn', 'Một tối thật ấm áp', 'Một thử thách vui'] },
]

export const questionThemes = [
  {
    name: 'Ấm áp',
    questions: [
      'Điều nhỏ nào mình làm khiến bạn cảm thấy được yêu thương?',
      'Khoảnh khắc nào bên nhau gần đây làm bạn thấy nhẹ lòng?',
      'Bạn muốn được cổ vũ thế nào khi có một ngày khó khăn?',
      'Một thói quen chung nào bạn muốn hai đứa giữ lại lâu dài?',
    ],
  },
  {
    name: 'Kỷ niệm',
    questions: [
      'Buổi hẹn đầu tiên của hai bạn có chi tiết nào bạn vẫn nhớ?',
      'Lần nào cả hai cười nhiều nhất khi ở cùng nhau?',
      'Có nơi nào hai bạn muốn quay lại để sống lại một kỷ niệm?',
      'Bạn đã từng ngạc nhiên vui vẻ vì điều gì người kia làm?',
    ],
  },
  {
    name: 'Tương lai',
    questions: [
      'Một trải nghiệm mới nào bạn muốn cùng nhau thử trong năm nay?',
      'Một ngày cuối tuần lý tưởng trong tương lai của bạn trông thế nào?',
      'Hai bạn muốn học hoặc xây dựng điều gì cùng nhau?',
      'Nếu có một chuyến đi ngắn, bạn muốn nơi đó có điều gì?',
    ],
  },
] as const

export const wheelActivities = [
  'Chọn một bài hát rồi cùng nghe',
  'Đi dạo 15 phút và kể nhau nghe chuyện trong ngày',
  'Pha cho nhau một món đồ uống',
  'Chụp một tấm ảnh thật ngẫu nhiên',
  'Mỗi người kể một kỷ niệm yêu thích',
  'Chọn một món ăn mới để thử',
  'Cùng xem một đoạn phim ngắn vui',
  'Viết cho nhau một lời khen cụ thể',
]

export const challengeIdeas = [
  { title: '7 ngày gửi nhau một lời khen cụ thể', description: 'Mỗi ngày nói một điều thật lòng mà bạn trân trọng ở người kia.' },
  { title: 'Cùng thử một món mới', description: 'Chọn món chưa từng ăn và ghi lại cảm nhận của cả hai.' },
  { title: 'Một buổi tối không màn hình', description: 'Cất điện thoại trong một khoảng thời gian đã thống nhất.' },
  { title: 'Tạo một bộ ảnh kỷ niệm', description: 'Chụp vài khoảnh khắc bình thường trong tuần và chọn ảnh yêu thích.' },
] as const
