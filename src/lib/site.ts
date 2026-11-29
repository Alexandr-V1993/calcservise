export const SITE = {
  name: "CalcService.ru",
  tagline: "Онлайн-калькуляторы на каждый день",
  description:
    "Бесплатные онлайн-калькуляторы: кредиты и ипотека, налоги и зарплата, курсы валют, здоровье, математика, даты, строительство, авто и конвертер единиц. Без регистрации.",
  url: (
    process.env.NEXT_PUBLIC_SITE_URL || "https://calcservice.ru"
  ).replace(/\/$/, ""),
  locale: "ru_RU",
};
