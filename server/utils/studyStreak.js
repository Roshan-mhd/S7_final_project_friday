const previousDay = (date) => {
  const previous = new Date(`${date}T00:00:00.000Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  return previous.toISOString().slice(0, 10);
};

export const calculateStudyStreak = (loginDates, now = new Date()) => {
  const validDates = [...new Set(loginDates)].filter((date) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return false;
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    return (
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === date
    );
  });

  if (validDates.length === 0) {
    return 0;
  }

  const today = now.toISOString().slice(0, 10);
  const yesterday = previousDay(today);
  const latestDate = validDates.reduce(
    (latest, date) => (date > latest ? date : latest),
    validDates[0],
  );

  if (latestDate !== today && latestDate !== yesterday) {
    return 0;
  }

  const dates = new Set(validDates);
  let currentDate = latestDate;
  let streak = 0;

  while (dates.has(currentDate)) {
    streak += 1;
    currentDate = previousDay(currentDate);
  }

  return streak;
};
