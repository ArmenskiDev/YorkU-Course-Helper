import { findProfessor, getProfessorRating } from "./lib/rmp.js";

const name = "Jackie Wang";

console.log(`=== findProfessor("${name}") raw results ===`);
const all = await findProfessor(name);
console.log(JSON.stringify(all, null, 2));

console.log(`\n=== getProfessorRating("${name}") picked result ===`);
const picked = await getProfessorRating(name);
console.log(JSON.stringify(picked, null, 2));
