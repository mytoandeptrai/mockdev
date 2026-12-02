/** Vietnamese dong, e.g. `99.000 ₫`. */
export const formatVnd = (amount: number) => `${new Intl.NumberFormat('vi-VN').format(amount)} ₫`;
