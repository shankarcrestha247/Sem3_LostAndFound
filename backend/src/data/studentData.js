export const students = [
  { id: 1, name: "Ayusha", course: "Computing" },
  { id: 2, name: "Sashank", course: "Computing" },
  { id: 3, name: "Adhar", course: "Computing" },
  { id: 4, name: "Bhagirath", course: "Computing" },
];
let nxtId = 5;

export function generateId(){
    return nxtId++;
}