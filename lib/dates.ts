const formatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
});

/** For example "29 Nov 2024". The same on the server and in every visitor's time zone. */
export const formatDate = (date: Date) => formatter.format(date);
