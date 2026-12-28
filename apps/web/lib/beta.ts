// Beta users are the first people who signed up. The mark is all they get: every feature is open to the others too.
export const BETA_PLACES = 50;

// `last` is when the person with the last place joined, undefined while places are left.
export const betaUser = (joined: Date, last: Date | undefined) => !last || joined <= last;

// Others see it next to a review from this day on: announced on the privacy page first.
export const betaIsPublic = () => Date.now() >= Date.parse("2027-01-06T00:00:00+09:00");
