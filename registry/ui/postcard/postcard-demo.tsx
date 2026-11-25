import { Postcard, type PostcardFrontData, type PostcardBackData } from './postcard'

const front: PostcardFrontData = {
  imageSrc: "https://ghost-ui.com/images/postcard_frontcover.webp",
  imageAlt: "Fog drifting over forested hills",
  imageEffect: "vintage",
  quote: "A Bicycle for the Mind.",
  caption: "santa cruz mountains, 7:00 am.",
};

const back: PostcardBackData = {
  header: <p>I'm Steve.</p>,
  message: [
    "I work nights at a video game company. By day, my friend and I build a computer in a garage.",
    "Computers are messy kits for hobbyists. We want a simple tool for the mind that anyone can use.",
    "We finished our first printed circuit board. Even the hidden parts are laid out perfectly.",
    "We are looking for people who see what this could become. We are building something that matters.",
  ],
  closing: "Stay hungry. Stay foolish.",
  senderLocation: "Los Altos",
  senderDate: "1 Apr 1976",
  senderTime: "07:00 AM",
  senderGmt: "GMT-8",
  receiverLocation: "Earth",
  stampSrc: "https://ghost-ui.com/images/postcard_stamp.webp",
  stampAlt: "A towering tree above the Santa Cruz coast",
};

export function PostcardDemo() {
  return <Postcard defaultFace="front" autoplay={false} front={front} back={back} />
}
export function PostcardPrimaryDemo() {
  return <Postcard variant="primary" defaultFace="front" autoplay={false} front={front} back={back} />
}
export function PostcardNoSwitcherDemo() {
  return <Postcard showSwitcher={false} front={front} back={back} />
}
