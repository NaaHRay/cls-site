// Quizzers' Circuit copy. The name is kept in one place.
export const QUIZZERS_NAME = "Quizzers' Circuit";
export const QUIZZERS_PATH = "/sub-clubs/quizzers-circuit";

// Where a poster leads. Every poster opens the same page for now; per-poster pages change only this.
export const posterTarget = (_poster: number) => `${QUIZZERS_PATH}/about`;
