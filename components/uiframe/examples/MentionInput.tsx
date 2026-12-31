"use client";

import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AtIcon, HashtagIcon } from "@hugeicons/core-free-icons";
import { Button } from "../Button";
import { MentionInput, mentionInputSerialize, type MentionInputHandle, type MentionInputValue } from "../MentionInput";
import css from "./MentionInput.module.css";

const people = [
  { id: "u1", name: "Maren Holt", role: "Operations lead" }, { id: "u2", name: "Tomas Reyk", role: "Purchasing" },
  { id: "u3", name: "Ines Marlowe", role: "Project owner" }, { id: "u4", name: "Marcus Adeyemi", role: "Warehouse" },
  { id: "u5", name: "Renée Walden", role: "Finance" }, { id: "u6", name: "Yuki Sorensen", role: "Support" }
];
const channels = [
  { id: "c1", name: "supplier-review", description: "Contracts and quotes", members: 14 },
  { id: "c2", name: "warehouse", description: "Daily shipping notes", members: 32 }, { id: "c3", name: "returns", members: 9 }
];
const start = "@Maren Holt can you check the return rates in #returns before Friday?";
const first: MentionInputValue = {
  text: start,
  mentions: [
    { kind: "person", id: "u1", label: "Maren Holt", start: 0, end: 11 },
    { kind: "channel", id: "c3", label: "returns", start: start.indexOf("#"), end: start.indexOf("#") + 8 }
  ]
};

export default function MentionInputDemo() {
  const [value, setValue] = useState(first);
  const [posts, setPosts] = useState<MentionInputValue[]>([]);
  const box = useRef<MentionInputHandle>(null);
  function post(next: MentionInputValue) {
    if (!next.text.trim()) return;
    setPosts(old => [...old.slice(-1), next]);
    setValue({ text: "", mentions: [] });
    box.current?.focus();
  }
  return (
    <div className={css.thread}>
      <div className={css.note}>
        <strong>Ines Marlowe</strong>
        <p>The new supplier quotes are in. Who can take the first look?</p>
      </div>
      {posts.map((item, index) => (
        <div key={index} className={css.note}>
          <strong>You</strong>
          <p>{item.text}</p>
          <code>{mentionInputSerialize(item)}</code>
        </div>
      ))}
      <MentionInput ref={box} label="Comment" placeholder="Write a comment, @ for people, # for channels" people={people} channels={channels}
        value={value} onChange={setValue} onSubmit={post}
        footer={<>
          <Button variant="ghost" size="sm" iconOnly aria-label="Mention a person" onClick={() => box.current?.open("person")}><HugeiconsIcon icon={AtIcon} size={16} strokeWidth={1.6} aria-hidden /></Button>
          <Button variant="ghost" size="sm" iconOnly aria-label="Link a channel" onClick={() => box.current?.open("channel")}><HugeiconsIcon icon={HashtagIcon} size={16} strokeWidth={1.6} aria-hidden /></Button>
          <Button size="sm" className={css.push} disabled={!value.text.trim()} onClick={() => post(value)}>Comment</Button>
        </>} />
    </div>
  );
}
