export const generateNext14Days = () => {
  const days = [];
  const today = new Date();

  for (let i = 0; i < 14; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);

    const formattedDate = date.toLocaleDateString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });

    days.push({
      date: formattedDate,
      dateObj: date,
      available: false,
      slots: [],
      timeRange: "Loading...",
    });
  }
  return days;
};
export const processAvailabilityData = (availData) => {
  if (!availData || !Array.isArray(availData)) return generateNext14Days();

  const dayNames = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const processed = [];
  const today = new Date();

  for (let i = 0; i < 14; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const dayName = dayNames[date.getDay()];

    const formattedDate = date.toLocaleDateString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });

    // Find availability for this day
    const dayAvailability = availData.find((av) => av.days === dayName);

    if (dayAvailability && !dayAvailability.isClosedToday) {
      processed.push({
        date: formattedDate,
        dateObj: date,
        available: true,
        timeRange: `${dayAvailability.open} - ${dayAvailability.close}`,
      });
    } else {
      processed.push({
        date: formattedDate,
        dateObj: date,
        available: false,
        timeRange: dayAvailability && dayAvailability.isClosedToday ? "Closed" : "Not Available",
      });
    }
  }
  return processed;
};
