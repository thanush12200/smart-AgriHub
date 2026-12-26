// Names that a visitor types can be anything, also "constructor", which every object knows.
export const own = (object, name) => new Map(Object.entries(object)).get(name);
