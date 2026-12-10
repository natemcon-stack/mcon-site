"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import PostBody from "@/components/PostBody";
import { formatDate } from "@/lib/markup";

// The blog editor: a list of posts, and one editing screen with a text box, an "Add photo"
// button, a preview and Save / Publish.
//
// Written for someone typing on a phone between jobs, so:
//  - photos are shrunk before upload (a phone photo is several MB; the host refuses
//    anything over 4.5 MB, and the page would be slow for visitors anyway),
//  - what you type is also kept on this device as you go, so a dropped connection or a
//    closed tab doesn't lose a half-written post.

const EMPTY = {
  id: null, slug: null, title: "", body: "", excerpt: "", cover_image: "",
  published: false, published_at: null,
};
const CONTENT_KEYS = ["title", "body", "excerpt", "cover_image"];
const pick = (d) => Object.fromEntries(CONTENT_KEYS.map((k) => [k, d[k] || ""]));

const field = "w-full border border-rule bg-paper px-3 py-2.5 text-base focus:border-red";
const label = "mb-1.5 block text-sm text-cedar";
const btn = "border border-ink px-4 py-2 font-display text-sm font-600 hover:bg-concrete disabled:opacity-60";
const btnRed = "bg-red px-5 py-2.5 font-display text-base font-600 text-paper hover:bg-red-dark disabled:opacity-60";

const backupKey = (id) => `mcon-blog-draft:${id || "new"}`;
function readBackup(id) {
  try { return JSON.parse(localStorage.getItem(backupKey(id)) || "null"); } catch { return null; }
}
function writeBackup(id, value) {
  try { localStorage.setItem(backupKey(id), JSON.stringify(value)); } catch {}
}
function clearBackup(id) {
  try { localStorage.removeItem(backupKey(id)); } catch {}
}

// Shrinks a photo to 1600px on its longest side and saves it as a JPEG. Phones record the
// way the camera was held as a tag on the file; drawing through a canvas applies it, so
// photos come out the right way up.
async function shrink(file, max = 1600) {
  if (file.type === "image/gif") return file;
  try {
    let source, w, h, close = () => {};
    try {
      source = await createImageBitmap(file, { imageOrientation: "from-image" });
      w = source.width; h = source.height; close = () => source.close && source.close();
    } catch {
      // Older browsers: load it as a normal image, which also applies the orientation.
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await img.decode();
      source = img; w = img.naturalWidth; h = img.naturalHeight;
      close = () => URL.revokeObjectURL(img.src);
    }
    const scale = Math.min(1, max / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // transparent PNGs would otherwise turn black as JPEGs
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (blob) return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {}
  return file; // couldn't shrink it; the server will refuse it if it's too big
}

async function uploadPhoto(file) {
  const small = await shrink(file);
  const form = new FormData();
  form.append("file", small);
  const res = await fetch("/api/blog/upload", { method: "POST", body: form });
  if (!res.ok) throw new Error(await res.text());
  return (await res.json()).url;
}

export default function BlogAdmin({ initialPosts }) {
  const [posts, setPosts] = useState(initialPosts);
  const [view, setView] = useState("list"); // list | edit
  const [draft, setDraft] = useState(EMPTY);
  const [saved, setSaved] = useState(pick(EMPTY));
  const [msg, setMsg] = useState(null); // { kind: "ok" | "error", text, href? }
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [preview, setPreview] = useState(false);
  const [backup, setBackup] = useState(null);

  // The editor's working copy lives in a ref as well as in state, because several photos
  // can finish uploading one after another and each one has to see the text as the
  // previous one left it, not as it was when the upload started.
  const draftRef = useRef(EMPTY);
  const selRef = useRef({ start: 0, end: 0 });
  const pendingSel = useRef(null);
  const taRef = useRef(null);
  const fileRef = useRef(null);

  const update = (patch) => {
    draftRef.current = { ...draftRef.current, ...patch };
    setDraft(draftRef.current);
  };

  const dirty = CONTENT_KEYS.some((k) => (draft[k] || "") !== (saved[k] || ""));

  // Put the caret where an edit says it should go, once React has drawn the new text.
  useLayoutEffect(() => {
    const ta = taRef.current;
    if (ta && pendingSel.current) {
      const [s, e] = pendingSel.current;
      pendingSel.current = null;
      ta.focus();
      ta.setSelectionRange(s, e);
      selRef.current = { start: s, end: e };
    }
  }, [draft.body]);

  // Keep a copy on this device while there are unsaved changes.
  useEffect(() => {
    if (view === "edit" && dirty) writeBackup(draft.id, pick(draft));
  }, [view, dirty, draft]);

  // Warn before the tab is closed with unsaved changes.
  useEffect(() => {
    if (!(view === "edit" && dirty)) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [view, dirty]);

  function open(post) {
    const d = post ? { ...EMPTY, ...post, cover_image: post.cover_image || "" } : { ...EMPTY };
    draftRef.current = d;
    setDraft(d);
    setSaved(pick(d));
    selRef.current = { start: d.body.length, end: d.body.length };
    setMsg(null);
    setPreview(false);
    const b = readBackup(d.id);
    const differs = b && CONTENT_KEYS.some((k) => (b[k] || "") !== (d[k] || ""));
    setBackup(differs ? b : null);
    setView("edit");
    window.scrollTo(0, 0);
  }

  function back() {
    if (dirty && !window.confirm("You have changes that aren't saved. Leave without saving?")) return;
    setView("list");
  }

  // ---- text editing helpers -------------------------------------------------------

  function replaceRange(start, end, text, selStart, selEnd) {
    const body = draftRef.current.body;
    update({ body: body.slice(0, start) + text + body.slice(end) });
    pendingSel.current = [selStart, selEnd];
  }

  function wrapSelection(open, close, placeholder) {
    const { start, end } = selRef.current;
    const body = draftRef.current.body;
    const chosen = body.slice(start, end) || placeholder;
    replaceRange(start, end, open + chosen + close, start + open.length, start + open.length + chosen.length);
  }

  function toggleHeading() {
    const body = draftRef.current.body;
    const { start } = selRef.current;
    const lineStart = start === 0 ? 0 : body.lastIndexOf("\n", start - 1) + 1;
    if (body.startsWith("## ", lineStart)) {
      replaceRange(lineStart, lineStart + 3, "", Math.max(lineStart, start - 3), Math.max(lineStart, start - 3));
    } else {
      replaceRange(lineStart, lineStart, "## ", start + 3, start + 3);
    }
  }

  function addLink() {
    const url = window.prompt("Where should the link go? (a web address, starting with https://)");
    if (!url) return;
    const { start, end } = selRef.current;
    const body = draftRef.current.body;
    const chosen = body.slice(start, end) || "link text";
    const text = `[${chosen}](${url.trim()})`;
    replaceRange(start, end, text, start + 1, start + 1 + chosen.length);
  }

  // A photo goes on its own line with a blank line either side. For several photos at
  // once only the last caption is selected, so the next photo doesn't overwrite it.
  function insertPhoto(url, selectCaption) {
    const { start, end } = selRef.current;
    const body = draftRef.current.body;
    const before = body.slice(0, start);
    const after = body.slice(end);
    const lead = !before ? "" : before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const trail = after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
    const placeholder = "Describe this photo";
    const block = `![${placeholder}](${url})`;
    const blockStart = start + lead.length;
    const caret = blockStart + block.length + trail.length;
    update({ body: before + lead + block + trail + after });
    selRef.current = { start: caret, end: caret };
    pendingSel.current = selectCaption
      ? [blockStart + 2, blockStart + 2 + placeholder.length]
      : [caret, caret];
  }

  async function addPhotos(fileList, target) {
    const files = [...fileList].filter((f) => f.type.startsWith("image/"));
    if (!files.length) {
      setMsg({ kind: "error", text: "That doesn't look like a photo. Try a JPG or PNG." });
      return;
    }
    setMsg(null);
    setUploading((n) => n + files.length);
    for (let i = 0; i < files.length; i++) {
      try {
        const url = await uploadPhoto(files[i]);
        if (target === "cover") update({ cover_image: url });
        else insertPhoto(url, i === files.length - 1);
      } catch (err) {
        setMsg({ kind: "error", text: `${files[i].name || "Photo"}: ${err.message}` });
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  // ---- saving ---------------------------------------------------------------------

  async function save(publish) {
    setBusy(true);
    setMsg(null);
    const d = draftRef.current;
    try {
      const res = await fetch("/api/blog/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: d.id, title: d.title, body: d.body, excerpt: d.excerpt,
          cover_image: d.cover_image || null, published: publish,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        setMsg({
          kind: "error",
          text: res.status === 401
            ? "You've been signed out. Reload this page and sign in again. Your text is kept on this device."
            : text,
        });
        return;
      }
      const { post } = await res.json();
      clearBackup(d.id);
      clearBackup(post.id);
      setBackup(null);
      draftRef.current = { ...EMPTY, ...post, cover_image: post.cover_image || "" };
      setDraft(draftRef.current);
      setSaved(pick(draftRef.current));
      setPosts((list) => [post, ...list.filter((p) => p.id !== post.id)]);
      setMsg(
        post.published
          ? { kind: "ok", text: d.published ? "Changes saved. The post is live." : "Published. The post is live.", href: `/blog/${post.slug}` }
          : { kind: "ok", text: "Saved as a draft. Visitors can't see it." }
      );
    } catch {
      setMsg({ kind: "error", text: "Couldn't reach the site. Your text is kept on this device. Try again when you have a connection." });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const d = draftRef.current;
    if (!d.id) return;
    if (!window.confirm(`Delete "${d.title || "this post"}"? This can't be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/blog/posts?id=${encodeURIComponent(d.id)}`, { method: "DELETE" });
      if (!res.ok) {
        setMsg({ kind: "error", text: await res.text() });
        return;
      }
      clearBackup(d.id);
      setPosts((list) => list.filter((p) => p.id !== d.id));
      setSaved(pick(d)); // so leaving doesn't warn about changes to a deleted post
      setView("list");
    } catch {
      setMsg({ kind: "error", text: "Couldn't reach the site. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await fetch("/api/blog/logout", { method: "POST" }).catch(() => {});
    window.location.reload();
  }

  // ---- list view ------------------------------------------------------------------

  if (view === "list") {
    return (
      <div className="mx-auto max-w-2xl px-5 py-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-display text-3xl font-700">Blog posts</h1>
          <div className="flex gap-3">
            <button onClick={() => open(null)} className={btnRed}>New post</button>
            <button onClick={signOut} className={btn}>Sign out</button>
          </div>
        </div>

        {posts.length === 0 ? (
          <p className="mt-10 text-base leading-relaxed">No posts yet. Tap &ldquo;New post&rdquo; to write the first one.</p>
        ) : (
          <ul className="mt-8">
            {posts.map((p) => (
              <li key={p.id} className="rule-item flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
                <button onClick={() => open(p)} className="text-left font-display text-lg font-600 hover:text-red">
                  {p.title || "Untitled"}
                </button>
                <span className="text-sm text-cedar">
                  {p.published ? `Published ${formatDate(p.published_at)}` : "Draft"}
                  {p.published && (
                    <>
                      {" · "}
                      <a href={`/blog/${p.slug}`} target="_blank" rel="noopener" className="underline hover:text-red">View</a>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  // ---- edit view ------------------------------------------------------------------

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <div className="flex items-center justify-between gap-3">
        <button onClick={back} className="text-sm text-cedar hover:text-red">← All posts</button>
        {dirty && <span className="text-sm text-cedar">Unsaved changes</span>}
      </div>

      {backup && (
        <div className="mt-5 border border-rule bg-concrete p-4 text-base">
          <p>There&apos;s a newer version of this post saved on this device from earlier, that never got saved to the site.</p>
          <div className="mt-3 flex gap-3">
            <button
              className={btn}
              onClick={() => { update(backup); setBackup(null); }}
            >
              Restore it
            </button>
            <button
              className={btn}
              onClick={() => { clearBackup(draftRef.current.id); setBackup(null); }}
            >
              Discard it
            </button>
          </div>
        </div>
      )}

      <div className="mt-6">
        <label htmlFor="title" className={label}>Title</label>
        <input
          id="title"
          value={draft.title}
          onChange={(e) => update({ title: e.target.value })}
          maxLength={140}
          className={`${field} font-display text-xl font-600`}
        />
        {draft.slug && draft.published_at && (
          <p className="mt-1.5 text-sm text-cedar">Web address: /blog/{draft.slug}</p>
        )}
      </div>

      <div className="mt-6">
        <p className={label}>Cover photo (shows on the blog list, and when the post is shared)</p>
        {draft.cover_image ? (
          <div className="flex items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={draft.cover_image} alt="" className="h-24 w-36 border border-rule object-cover" />
            <div className="flex flex-col gap-2">
              <label className={`${btn} cursor-pointer text-center`}>
                Change
                <input type="file" accept="image/*" hidden
                  onChange={(e) => { addPhotos(e.target.files, "cover"); e.target.value = ""; }} />
              </label>
              <button className={btn} onClick={() => update({ cover_image: "" })}>Remove</button>
            </div>
          </div>
        ) : (
          <label className={`${btn} inline-block cursor-pointer`}>
            Add a cover photo
            <input type="file" accept="image/*" hidden
              onChange={(e) => { addPhotos(e.target.files, "cover"); e.target.value = ""; }} />
          </label>
        )}
        <p className="mt-1.5 text-sm text-cedar">Optional. Without one, the first photo in the post is used.</p>
      </div>

      <div className="mt-6">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <label htmlFor="body" className="mr-auto text-sm text-cedar">Post</label>
          <button className={btn} onClick={() => fileRef.current && fileRef.current.click()}>Add photo</button>
          <button className={btn} onClick={toggleHeading}>Heading</button>
          <button className={btn} onClick={() => wrapSelection("**", "**", "bold text")}>Bold</button>
          <button className={btn} onClick={addLink}>Link</button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden
            onChange={(e) => { addPhotos(e.target.files, "body"); e.target.value = ""; }} />
        </div>

        <textarea
          id="body"
          ref={taRef}
          value={draft.body}
          rows={18}
          onChange={(e) => {
            selRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd };
            update({ body: e.target.value });
          }}
          onSelect={(e) => { selRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }; }}
          onBlur={(e) => { selRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }; }}
          onPaste={(e) => {
            const imgs = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith("image/"));
            if (imgs.length) { e.preventDefault(); addPhotos(imgs, "body"); }
          }}
          onDrop={(e) => {
            const imgs = [...(e.dataTransfer?.files || [])].filter((f) => f.type.startsWith("image/"));
            if (imgs.length) { e.preventDefault(); addPhotos(imgs, "body"); }
          }}
          className={`${field} min-h-[20rem] leading-relaxed`}
          placeholder="Start typing. Leave a blank line between paragraphs."
        />

        {uploading > 0 && (
          <p role="status" className="mt-2 text-sm text-cedar">
            Uploading {uploading} photo{uploading > 1 ? "s" : ""}…
          </p>
        )}

        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-cedar">How to format</summary>
          <div className="mt-2 space-y-1.5 leading-relaxed">
            <p>A blank line starts a new paragraph.</p>
            <p><code>## A heading</code> on its own line makes a heading.</p>
            <p><code>- an item</code> on its own line makes a bulleted list.</p>
            <p><code>**like this**</code> is bold. <code>[words](https://address)</code> is a link.</p>
            <p>
              &ldquo;Add photo&rdquo; puts a photo where your cursor is. The words inside the
              square brackets are its caption, and what screen readers and Google read, so
              replace &ldquo;Describe this photo&rdquo; with a line about what it shows. You
              can also drag photos in or paste them.
            </p>
          </div>
        </details>
      </div>

      <div className="mt-6">
        <label htmlFor="excerpt" className={label}>Summary (optional)</label>
        <textarea
          id="excerpt"
          rows={2}
          maxLength={300}
          value={draft.excerpt}
          onChange={(e) => update({ excerpt: e.target.value })}
          className={field}
          placeholder="One or two sentences for the blog list and Google. Leave blank to use the first paragraph."
        />
      </div>

      <div className="mt-6">
        <button className={btn} onClick={() => setPreview((v) => !v)}>
          {preview ? "Hide preview" : "Preview"}
        </button>
        {preview && (
          <div className="mt-4 border border-rule p-5">
            <h1 className="font-display text-3xl font-700">{draft.title || "Untitled"}</h1>
            <div className="mt-6">
              <PostBody body={draft.body} />
            </div>
          </div>
        )}
      </div>

      {msg && (
        <p role="status" className={`mt-6 text-base ${msg.kind === "error" ? "text-red" : ""}`}>
          {msg.text}
          {msg.href && (
            <>
              {" "}
              <a href={msg.href} target="_blank" rel="noopener" className="underline">View it</a>
            </>
          )}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-rule pt-6">
        {draft.published ? (
          <>
            <button className={btnRed} disabled={busy || uploading > 0} onClick={() => save(true)}>
              {busy ? "Saving…" : "Save changes"}
            </button>
            <button className={btn} disabled={busy || uploading > 0} onClick={() => save(false)}>
              Unpublish
            </button>
          </>
        ) : (
          <>
            <button className={btnRed} disabled={busy || uploading > 0} onClick={() => save(true)}>
              {busy ? "Saving…" : "Publish"}
            </button>
            <button className={btn} disabled={busy || uploading > 0} onClick={() => save(false)}>
              Save draft
            </button>
          </>
        )}
        {draft.id && (
          <button className="ml-auto text-sm text-red underline" disabled={busy} onClick={remove}>
            Delete post
          </button>
        )}
      </div>
    </div>
  );
}
