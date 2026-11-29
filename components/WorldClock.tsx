import WorldClockView from "@/components/WorldClockView";
import { getWorldClockData } from "@/lib/world-clock";

// World map with the local time, date and weather of the countries we work
// with (Dashboard) - handy before calling a customer or supplier abroad
export default async function WorldClock() {
  const data = await getWorldClockData();
  return (
    <WorldClockView
      data={data}
      title="World clock & weather"
      text="Local time, date and weather in our markets - check before you call a customer, employer or supplier abroad."
    />
  );
}
