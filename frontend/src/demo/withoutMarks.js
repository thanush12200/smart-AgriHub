// "Kolār" becomes "Kolar".
export const withoutMarks = (text) => text.normalize('NFD').replace(/\p{M}/gu, '');
