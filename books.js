/** Catalog format: each page has a stable ID, type, chapter, label, and optional artwork tile. */
const animalGroups = [
  {id:"pets-farm",label:"Pets & farm animals",names:["Cat","Dog","Rabbit","Hamster","Guinea Pig","Goldfish","Budgerigar","Ferret","Cow","Horse","Pig","Sheep","Goat","Donkey","Chicken","Duck"]},
  {id:"woodland",label:"Farm & woodland animals",names:["Turkey","Goose","Rooster","Llama","Alpaca","Deer","Red Fox","Gray Wolf","Brown Bear","Raccoon","Squirrel","Hedgehog","Skunk","Beaver","Otter","Moose"]},
  {id:"grassland",label:"Grasslands & safari",names:["Bison","Giraffe","African Elephant","Lion","Zebra","Rhinoceros","Hippopotamus","Cheetah","Leopard","Meerkat","Ostrich","Warthog","Gazelle","Hyena","Gorilla","Chimpanzee"]},
  {id:"jungle",label:"Forests & reptiles",names:["Orangutan","Sloth","Jaguar","Tiger","Giant Panda","Red Panda","Toucan","Macaw","Tapir","Capybara","Okapi","Tree Frog","Chameleon","Iguana","Crocodile","Komodo Dragon"]},
  {id:"ocean",label:"Ocean animals",names:["Bottlenose Dolphin","Blue Whale","Orca","Great White Shark","Sea Turtle","Octopus","Squid","Seahorse","Clownfish","Manta Ray","Jellyfish","Starfish","Crab","Lobster","Walrus","Harbor Seal"]},
  {id:"birds-more",label:"Birds & Australian animals",names:["Penguin","Flamingo","Peacock","Bald Eagle","Barn Owl","Hummingbird","Pelican","Puffin","Woodpecker","Swan","Kingfisher","Kangaroo","Koala","Wombat","Platypus","Tasmanian Devil"]},
  {id:"small-creatures",label:"Little creatures",names:["Monarch Butterfly","Ladybug","Honey Bee","Garden Snail"]}
];
const colors=["#e0f3e7","#eee2fa","#fff1d1","#dbedf6","#fae7d8","#e4eed5","#fff2e1","#e9e5f7"];
// Keep original sheets for design comparisons and past approvals. Current previews use the two-panel renders below.
const SHEETS = {
  "pets-farm": "assets/pets-farm.webp",
  "woodland": "assets/woodland.webp",
  "grassland": "assets/grassland.webp",
  "jungle": "assets/jungle.webp",
  "ocean": "assets/ocean.webp",
  "birds-more": "assets/birds-more.webp",
  "small-creatures": "assets/small-creatures.webp"
};
const animals = animalGroups.flatMap(g=>g.names.map((name,i)=>{
  const n = g.names.length===4?2:4;
  return {id:name.toLowerCase().replace(/[^a-z0-9]+/g,"-"),type:"animal",label:name,chapter:g.label,art:SHEETS[g.id]?{src:SHEETS[g.id],grid:n,index:i}:null};
})).map((p,i)=>({...p,number:i+1,paper:colors[i%colors.length]}));
const BOOKS=[{
  id:"my-first-100-animals-v1",title:"My First 100 Animals",subtitle:"Look, Learn & Discover",size:"8.5 × 8.5 in",interiorCount:100, language:"English", ageRange:"3–5 years (proposed)",
  backCopy:{heading:"A whole world of animals awaits!",description:"Meet 100 animals from familiar pets to amazing ocean creatures. Explore their names and colorful illustrations, one animal at a time."},
  design:{status:"approved",approvedAt:"2026-12-24"},
  production:{status:"proof_review"},
  printProof:{version:"r2",directory:"assets/animals-r2",sizes:["8.5","6"],dpi:302},
  publication:{
    editions:[{format:"Paperback",status:"not_submitted",price:"$19.99 proposed"},{format:"Hardcover",status:"not_started"},{format:"Kindle eBook",status:"not_started"}],
    nextStep:"Compare the revised artwork and choose a trim size. Author and ISBN are open. No KDP submission."
  },
  pages:[
    {id:"front-cover",type:"cover",label:"Front cover",chapter:"Front cover",art:{src:"assets/concept.webp",cover:true}},
    ...animals,
    {id:"back-cover",type:"back",label:"Back cover",chapter:"Back cover"}
  ]
}];
if(typeof module!=="undefined")module.exports={BOOKS};
