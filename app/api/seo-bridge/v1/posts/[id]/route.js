import { randomUUID } from "node:crypto";
import { createHash } from "node:crypto";
import { getDb } from "@/lib/db";
import { bridge, fail, readJson, parseWrite, validateSeo, validateBody, validateName, validateImageUrl, slugify, postFull, fullSeo } from "@/lib/seoBridge";
import { getBlogsCollection, toApi } from "@/lib/blogsStore";

export const dynamic = "force-dynamic";

async function loadPost(id) {
  const db = await getDb();
  const blogsCol = await getBlogsCollection();
  const blog = await blogsCol.findOne({ slug: id });
  if (blog) {
    return { db, post: blog ? toApi(blog) : null, kind: "live" };
  }

  const pending = await db.collection("pending_changes").findOne({
    type: "post",
    target: "new post",
    status: "pending",
    "new_post.id": id,
  });

  if (!pending?.new_post) {
    return { db, post: null, kind: null };
  }

  const np = pending.new_post;
  return {
    db,
    kind: "pending",
    pending,
    post: {
      id: np.id,
      path: `/blogs/${np.id}`,
      name: np.name,
      status: "pending",
      version: createHash("sha1")
        .update(JSON.stringify([np.id, np.name, np.image, np.body, np.seo]))
        .digest("hex")
        .slice(0, 12),
      image: np.image,
      seo: fullSeo(np.seo),
      body: np.body ?? "",
      updated_at: pending.submitted_at ?? null,
    },
  };
}

// GET /posts/{id} : one blog in full, including body text
export const GET = bridge(async (_request, { id }) => {
  const { post } = await loadPost(id);
  if (!post) return { ...fail(404, "Post not found"), target: id };
  return { status: 200, target: id, body: postFull(post) };
});

// PUT /posts/{id} : submit SEO, body, or cover-image changes as a pending item
export const PUT = bridge(async (request, { id }) => {
  const parsed = await readJson(request);
  if (parsed.error) return fail(400, parsed.error);

  const w = parseWrite(parsed.data, { creating: false });
  if (w.error) return fail(400, w.error);
  if (typeof w.version !== "string" || w.version === "") {
    return fail(400, "version is required. Send the version you read from GET /posts/{id}");
  }

  const hasSeo = Object.keys(w.seoInput).length > 0;
  const hasBody = w.body !== undefined;
  const hasImage = w.image !== undefined;
  const hasTitle = w.title !== undefined || w.name !== undefined;
  const hasSlug = w.slug !== undefined;
  const changeCount = [hasSeo, hasBody, hasImage, hasTitle, hasSlug].filter(Boolean).length;
  if (changeCount > 1) {
    return fail(400, "Send title, slug, cover image, SEO fields, and body text in separate requests so each one can be reviewed on its own");
  }
  if (changeCount === 0) return fail(400, "Nothing to change. Send title, slug, an SEO field, the body, or the image");

  const seoCheck = validateSeo(w.seoInput);
  if (seoCheck.error) return fail(400, seoCheck.error);
  if (hasBody) {
    const bodyProblem = validateBody(w.body);
    if (bodyProblem) return fail(400, bodyProblem);
  }
  if (hasImage) {
    const imageProblem = validateImageUrl(w.image);
    if (imageProblem) return fail(400, imageProblem);
  }
  if (hasTitle) {
    const title = (w.title ?? w.name);
    const titleProblem = validateName(title);
    if (titleProblem) return fail(400, titleProblem);
  }
  if (hasSlug) {
    if (typeof w.slug !== "string") return fail(400, "slug must be a string");
    if (!slugify(w.slug)) return fail(400, "slug must contain letters or numbers");
  }

  const { db, post, kind, pending } = await loadPost(id);
  if (!post) return { ...fail(404, "Post not found"), target: id };

  if (w.version !== post.version) {
    return {
      ...fail(409, "The post changed after you read it. Read it again and resend your change.", {
        current_version: post.version,
      }),
      target: id,
    };
  }

  if (kind === "pending") {
    let set = {};
    let oldValue = {};
    let newValue = {};

    if (hasImage) {
      const image = w.image.trim();
      if (image === post.image) return { ...fail(400, "Nothing to change. The cover image is the same as the pending post"), target: id };
      set["new_post.image"] = image;
      set["new_value.image"] = image;
      oldValue.image = post.image ?? "";
      newValue.image = image;
    } else if (hasTitle) {
      const title = (w.title ?? w.name).trim();
      if (title === post.name) return { ...fail(400, "Nothing to change. The title is the same as the pending post"), target: id };
      set["new_post.name"] = title;
      set["new_value.name"] = title;
      oldValue.name = post.name;
      newValue.name = title;
    } else if (hasSlug) {
      const slug = slugify(w.slug);
      if (slug === post.id) return { ...fail(400, "Nothing to change. The slug is the same as the pending post"), target: id };
      const liveWithSlug = await getBlogsCollection().then((col) => col.findOne({ slug }, { projection: { slug: 1 } }));
      if (liveWithSlug) return fail(409, `A post with the URL /blogs/${slug} already exists`, { target: slug });
      const waitingWithSlug = await db.collection("pending_changes").findOne({
        type: "post",
        target: "new post",
        status: "pending",
        "new_post.id": slug,
        pending_id: { $ne: pending.pending_id },
      }, { projection: { pending_id: 1 } });
      if (waitingWithSlug) return fail(409, `A post with the URL /blogs/${slug} is waiting for approval`, { target: slug });
      set["new_post.id"] = slug;
      set["new_value.slug"] = slug;
      oldValue.slug = post.id;
      newValue.slug = slug;
    } else if (hasBody) {
      if (w.body === post.body) return { ...fail(400, "Nothing to change. The body is the same as the pending post"), target: id };
      set["new_post.body"] = w.body;
      set.proposed_body = w.body;
      set.old_body = post.body;
      oldValue.body = post.body;
      newValue.body = w.body;
    } else {
      return fail(400, "SEO changes are not available while a newly created post is pending");
    }

    set.submitted_at = new Date().toISOString();
    const decision = await db.collection("pending_changes").updateOne(
      {
        pending_id: pending.pending_id,
        status: "pending",
      },
      { $set: set }
    );

    if (!decision.modifiedCount) {
      return fail(409, "The pending post changed or was already decided");
    }

    return {
      status: 200,
      target: id,
      log: {
        old_value: oldValue,
        new_value: newValue,
      },
      body: {
        status: "pending",
        target: "new post",
        post_id: hasSlug ? slugify(w.slug) : id,
        message: "Pending post update submitted.",
      },
    };
  }

  const item = {
    pending_id: randomUUID(),
    type: "post",
    target: id,
    target_name: post.name,
    status: "pending",
    submitted_at: new Date().toISOString(),
    base_version: post.version,
  };
  let logValues;

  if (hasTitle) {
    const title = (w.title ?? w.name).trim();
    if (title === post.name) return { ...fail(400, "Nothing to change. The title is the same as the live post"), target: id };
    item.old_value = { name: post.name };
    item.new_value = { name: title };
    item.old_title = post.name;
    item.proposed_title = title;
    logValues = { old_value: item.old_value, new_value: item.new_value };
  } else if (hasSlug) {
    const slug = slugify(w.slug);
    if (slug === post.id) return { ...fail(400, "Nothing to change. The slug is the same as the live post"), target: id };
    const blogsCol = await getBlogsCollection();
    const liveWithSlug = await blogsCol.findOne({ slug }, { projection: { slug: 1 } });
    if (liveWithSlug) return fail(409, `A post with the URL /blogs/${slug} already exists`, { target: slug });
    item.old_value = { slug: post.id };
    item.new_value = { slug };
    item.old_slug = post.id;
    item.proposed_slug = slug;
    logValues = { old_value: item.old_value, new_value: item.new_value };
  } else if (hasImage) {
    const image = w.image.trim();
    if (image === post.image) {
      return { ...fail(400, "Nothing to change. The cover image is the same as the live post"), target: id };
    }
    item.old_value = { image: post.image ?? "" };
    item.new_value = { image };
    item.old_image = post.image ?? "";
    item.proposed_image = image;
    logValues = { old_value: item.old_value, new_value: item.new_value };
  } else if (hasBody) {
    if (w.body === post.body) return { ...fail(400, "Nothing to change. The body is the same as the live post"), target: id };
    item.old_body = post.body;
    item.proposed_body = w.body;
    logValues = { old_value: { body: item.old_body }, new_value: { body: w.body } };
  } else {
    const oldValue = {};
    const newValue = {};
    for (const [field, value] of Object.entries(seoCheck.seo)) {
      const current = post.seo[field] ?? "";
      if (current !== value) {
        oldValue[`seo.${field}`] = current;
        newValue[`seo.${field}`] = value;
      }
    }
    if (Object.keys(newValue).length === 0) {
      return { ...fail(400, "Nothing to change. These values are the same as the live post"), target: id };
    }
    item.old_value = oldValue;
    item.new_value = newValue;
    logValues = { old_value: oldValue, new_value: newValue };
  }

  await db.collection("pending_changes").insertOne(item);
  return {
    status: 202,
    target: id,
    log: logValues,
    body: { pending_id: item.pending_id, status: "pending", target: id },
  };
});