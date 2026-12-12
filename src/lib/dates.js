// 날짜를 "YYYY-MM-DD"(기본 날짜 입력과 같은 모양)로. 시간대 차이로 하루 밀리지 않게 로컬 날짜 기준.
export const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
