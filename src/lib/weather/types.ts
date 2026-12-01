export type WeatherCondition =
  | "clear"
  | "clouds"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunderstorm"
  | "fog"
  | "other";

export type Weather = {
  condition: WeatherCondition;
  /** Short text from the weather API, for example "light snow". */
  description: string;
  /** OpenWeatherMap condition code: https://openweathermap.org/weather-conditions */
  code: number;
  temperatureC: number;
  windMs: number;
  gustMs: number | null;
  visibilityM: number | null;
};

export type WeatherDelay = {
  /** Extra drive time, as a percentage of the normal drive (0–50). */
  extraPercent: number;
  /** Plain-language reasons to show the driver. Empty when nothing applies. */
  reasons: string[];
};
