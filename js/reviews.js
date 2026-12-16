import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { addDoc, collection, deleteDoc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { auth, db } from "./firebase-client.js?v=zh-hant-1";
import { sampleReview } from "./sample-reviews.js?v=zh-hant-1";

export function initReviews(kind, restaurantId) {
  const section = document.querySelector("#reviews");
  if (!section) throw new Error("找不到評論區。");
  section.hidden = false;
  section.innerHTML = `
    <div class="reviews-inner">
      <p class="eyebrow">YOUR EXPERIENCE</p>
      <h2>評論與評分</h2>
      <p>歡迎分享您的用餐心得。評論會與您的 Google 顯示名稱一同公開。</p>
      <p id="reviews-auth-status" role="status">正在確認登入狀態…</p>
      <a id="reviews-login" href="profile.html" hidden>前往登入</a>
      <form id="review-form" class="review-form" hidden>
        <label>評分
          <select name="rating" required>
            <option value="">選擇星等</option>
            <option value="5">★★★★★（5）</option>
            <option value="4">★★★★☆（4）</option>
            <option value="3">★★★☆☆（3）</option>
            <option value="2">★★☆☆☆（2）</option>
            <option value="1">★☆☆☆☆（1）</option>
          </select>
        </label>
        <label>評論
          <textarea name="comment" maxlength="500" required></textarea>
        </label>
        <div class="review-actions">
          <button class="button button-dark" type="submit">發表評論</button>
          <button id="review-cancel" class="review-action" type="button" hidden>取消編輯</button>
        </div>
      </form>
      <p id="review-action-status" role="status" aria-live="polite"></p>
      <p id="reviews-list-status" role="status" aria-live="polite">正在載入評論…</p>
      <div id="reviews-list" class="reviews-list"></div>
    </div>`;

  const authStatus = section.querySelector("#reviews-auth-status");
  const login = section.querySelector("#reviews-login");
  const form = section.querySelector("#review-form");
  const rating = form.elements.rating;
  const comment = form.elements.comment;
  const submit = form.querySelector('button[type="submit"]');
  const cancel = section.querySelector("#review-cancel");
  const actionStatus = section.querySelector("#review-action-status");
  const listStatus = section.querySelector("#reviews-list-status");
  const list = section.querySelector("#reviews-list");
  let user = null;
  let editing = null;
  let entries = null;
  let busy = false;
  let authGeneration = 0;

  function resetForm() {
    editing = null;
    form.reset();
    submit.textContent = "發表評論";
    cancel.hidden = true;
  }

  function render() {
    list.replaceChildren();
    if (!entries) return;
    const sample = entries.length === 0 ? sampleReview(kind, restaurantId) : null;
    if (sample) {
      listStatus.textContent = "目前沒有評論（僅在本機顯示示範評論）。";
      const card = document.createElement("article");
      card.className = "review-card";
      const author = document.createElement("strong");
      author.textContent = "示範評論";
      const stars = document.createElement("span");
      stars.className = "review-stars";
      stars.textContent = "★".repeat(sample.rating) + "☆".repeat(5 - sample.rating);
      stars.setAttribute("role", "img");
      stars.setAttribute("aria-label", `示範評分，滿分 5 分中的 ${sample.rating} 分`);
      const header = document.createElement("div");
      header.className = "review-card-header";
      header.append(author, stars);
      const text = document.createElement("p");
      text.className = "review-comment";
      text.textContent = sample.comment;
      card.append(header, text);
      list.append(card);
      return;
    }
    listStatus.textContent = entries.length ? `${entries.length} 則評論` : "目前沒有評論。";
    entries.forEach((entry) => {
      const data = entry.data();
      const card = document.createElement("article");
      card.className = "review-card";
      const header = document.createElement("div");
      header.className = "review-card-header";
      const author = document.createElement("strong");
      author.textContent = data.authorName === "Google ユーザー" ? "Google 使用者" : data.authorName;
      const stars = document.createElement("span");
      stars.className = "review-stars";
      if (Number.isInteger(data.rating) && data.rating >= 1 && data.rating <= 5) {
        stars.textContent = "★".repeat(data.rating) + "☆".repeat(5 - data.rating);
        stars.setAttribute("role", "img");
        stars.setAttribute("aria-label", `滿分 5 分中的 ${data.rating} 分`);
      } else {
        console.error("Invalid review rating:", entry.id);
        stars.textContent = "無法確認評分資料。";
      }
      header.append(author, stars);
      const text = document.createElement("p");
      text.className = "review-comment";
      text.textContent = data.comment;
      card.append(header, text);

      if (user && data.authorId === user.uid) {
        const actions = document.createElement("div");
        actions.className = "review-actions";
        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "review-action";
        edit.textContent = "編輯";
        edit.disabled = busy;
        edit.addEventListener("click", () => {
          editing = entry.ref;
          rating.value = String(data.rating);
          comment.value = data.comment;
          submit.textContent = "儲存修改";
          cancel.hidden = false;
          actionStatus.textContent = "";
          rating.focus();
        });
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "review-action";
        remove.textContent = "刪除";
        remove.disabled = busy;
        remove.addEventListener("click", async () => {
          if (busy) return;
          if (!window.confirm("確定要刪除這則評論嗎？")) return;
          busy = true;
          const activeGeneration = authGeneration;
          submit.disabled = true;
          cancel.disabled = true;
          render();
          actionStatus.textContent = "";
          try {
            await deleteDoc(entry.ref);
            if (activeGeneration === authGeneration) {
              if (editing?.id === entry.id) resetForm();
              actionStatus.textContent = "評論已刪除。";
            }
          } catch (error) {
            console.error("Could not delete review:", error);
            if (activeGeneration === authGeneration) actionStatus.textContent = "無法刪除評論，請再試一次。";
          } finally {
            busy = false;
            submit.disabled = false;
            cancel.disabled = false;
            render();
          }
        });
        actions.append(edit, remove);
        card.append(actions);
      }
      list.append(card);
    });
  }

  if (!auth || !db || !["static", "community", "place"].includes(kind)
      || typeof restaurantId !== "string" || !/^[A-Za-z0-9_-]{1,256}$/.test(restaurantId)) {
    authStatus.textContent = "無法使用評論功能，請確認設定與餐廳資訊。";
    listStatus.textContent = "";
    return;
  }

  const reviews = collection(db, "restaurantReviews", `${kind}_${restaurantId}`, "reviews");
  onSnapshot(query(reviews, orderBy("createdAt", "desc")), (snapshot) => {
    entries = snapshot.docs;
    render();
  }, (error) => {
    console.error("Could not load reviews:", error);
    entries = null;
    list.replaceChildren();
    listStatus.textContent = "無法載入評論，請確認網路連線與設定。";
  });

  onAuthStateChanged(auth, (currentUser) => {
    authGeneration++;
    user = currentUser;
    resetForm();
    form.hidden = !user;
    login.hidden = Boolean(user);
    authStatus.textContent = user ? "您可以發表評論。" : "發表評論前請先使用 Google 登入。";
    actionStatus.textContent = "";
    render();
  }, (error) => {
    console.error("Could not check authentication for reviews:", error);
    authGeneration++;
    user = null;
    resetForm();
    form.hidden = true;
    login.hidden = false;
    authStatus.textContent = "無法確認登入狀態。";
    render();
  });

  cancel.addEventListener("click", () => {
    resetForm();
    actionStatus.textContent = "";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!user || busy) return;
    const activeUser = user;
    const activeGeneration = authGeneration;
    const selectedRating = Number(rating.value);
    const text = comment.value.trim();
    if (!Number.isInteger(selectedRating) || selectedRating < 1 || selectedRating > 5 || !text || text.length > 500) {
      actionStatus.textContent = "請選擇評分，並輸入 500 字以內的評論。";
      return;
    }
    busy = true;
    submit.disabled = true;
    cancel.disabled = true;
    render();
    actionStatus.textContent = "儲存中…";
    try {
      if (editing) {
        await updateDoc(editing, { rating: selectedRating, comment: text, updatedAt: serverTimestamp() });
      } else {
        const token = await activeUser.getIdTokenResult();
        if (activeGeneration !== authGeneration) return;
        const name = token.claims.name;
        const authorName = typeof name === "string" && name.length > 0 && name.length <= 100 ? name : "Google ユーザー";
        await addDoc(reviews, {
          authorId: activeUser.uid, authorName, rating: selectedRating, comment: text,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
      }
      if (activeGeneration === authGeneration) {
        resetForm();
        actionStatus.textContent = "評論已儲存。";
      }
    } catch (error) {
      console.error("Could not save review:", error);
      if (activeGeneration === authGeneration) actionStatus.textContent = "無法儲存評論，請確認網路連線與設定。";
    } finally {
      busy = false;
      submit.disabled = false;
      cancel.disabled = false;
      render();
    }
  });
}
