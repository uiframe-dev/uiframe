"use client";

import { Badge } from "../Badge";
import { Carousel } from "../Carousel";
import css from "./Carousel.module.css";

const rooms = [
  { name: "Harbour room", seats: 8, note: "Screen, whiteboard, view of the quay", free: true, photo: "harbour-room" },
  { name: "Garden studio", seats: 14, note: "Movable tables, opens to the terrace", free: true, photo: "garden-studio" },
  { name: "Quiet corner", seats: 2, note: "One desk and a door that closes", free: false, photo: "quiet-corner" },
  { name: "Long table", seats: 20, note: "Best for lunches and reviews", free: true, photo: "long-table" },
  { name: "Print workshop", seats: 6, note: "Cutter, press and drying racks", free: false, photo: "print-workshop" }
];

export default function CarouselDemo() {
  return (
    <Carousel label="Rooms to book" interval={4000}>
      {rooms.map(room => (
        <article key={room.name} className={css.card}>
          <img src={`https://uiframe.dev/photos/scenes/${room.photo}.webp`} alt="" draggable={false} />
          <div className={css.copy}>
            <h3>{room.name}</h3>
            <Badge tone={room.free ? "green" : "neutral"} dot>{room.free ? "Free now" : "In use"}</Badge>
            <p>{room.note}</p>
            <span>{room.seats} seats</span>
          </div>
        </article>
      ))}
    </Carousel>
  );
}
