export function getPrice(price: number, duration : "monthly" | "yearly") {
    return duration === "yearly" ? price * 10: price;
}