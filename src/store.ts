import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";

import { auth } from "./firebase";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  arrayUnion
} from "firebase/firestore";
import { db } from "./firebase";
export type User = { name: string; email: string; password: string };
export type Group = {
  code: string;
  name: string;
  budget: number;
  admin: string; // admin-ன் email
  members: string[]; // members-ன் email
  memberNames?: Record<string, string>;
  assignments: Record<string, string> | null;
  wishlists?: Record<string, string>;
  wishlistImages?: Record<string, string[]>;
  wishlistLinks?: Record<string, string>;
  eventDate?: string;
};

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}


export async function register(
  name: string,
  email: string,
  password: string
): Promise<string | null> {
  if (!name.trim() || !email.trim() || password.length < 6) {
    return "Name, email, password (6+ எழுத்து) தேவை";
  }

  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );

    const newUser: User = {
      name: name.trim(),
      email: credential.user.email ?? email.trim().toLowerCase(),
      password: ""
    };
    await setDoc(doc(db, "users", credential.user.uid), {
  name: name.trim(),
  email: credential.user.email
});

    const users = read<User[]>("users", []);
    users.push(newUser);
    write("users", users);

    return null;
  } catch (error) {
    return "Register செய்ய முடியவில்லை. Email ஏற்கனவே இருக்கலாம் அல்லது password சரிபார்க்கவும்.";
  }
}




export async function login(
  email: string,
  password: string
): Promise<{ user?: User; error?: string }> {
  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );

    const userRef = doc(db, "users", credential.user.uid);
    const userDoc = await getDoc(userRef);

    const localUser = read<User[]>("users", []).find(
      (u) => u.email === credential.user.email
    );

    const userName = userDoc.exists()
      ? userDoc.data().name
      : localUser?.name || credential.user.email?.split("@")[0] || "User";

    const user: User = {
      name: userName,
      email: credential.user.email ?? email,
      password: ""
    };

    if (!userDoc.exists()) {
      await setDoc(userRef, {
        name: userName,
        email: user.email
      });
    }

    write("session", user.email);

    const users = read<User[]>("users", []);
    const index = users.findIndex((u) => u.email === user.email);

    if (index >= 0) {
      users[index] = user;
    } else {
      users.push(user);
    }

    write("users", users);

    return { user };
  } catch (error) {
    console.error("Login error:", error);
    return { error: "Email அல்லது password தவறு" };
  }
}



export function getSession(): User | null {
  const email = read<string | null>("session", null);
  return read<User[]>("users", []).find((u) => u.email === email) ?? null;
}

export function logout() {
  localStorage.removeItem("session");
}

export async function createGroup(
  name: string,
  budget: number,
  admin: string,
adminName: string,
eventDate: string
): Promise<Group> {
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();

  const group: Group = {
    code,
    name,
    budget,
    admin,
    members: [admin],
    memberNames: { [admin]: adminName },
    
    assignments: null,
    eventDate
  };

  await setDoc(doc(db, "groups", code), group);

  return group;
}


export async function joinGroup(
  code: string,
email: string,
name: string
): Promise<string | null> {
  try {
    const groupRef = doc(
      db,
      "groups",
      code.trim().toUpperCase()
    );

    const groupDoc = await getDoc(groupRef);

    if (!groupDoc.exists()) {
      return "இந்த code-ல் group இல்லை";
    }

    const group = groupDoc.data() as Group;

    if (group.assignments) {
      return "Draw முடிந்துவிட்டது, இனி join செய்ய முடியாது";
    }

    if (group.members.includes(email)) {
      return "நீங்கள் ஏற்கனவே இந்த Group-ல் இருக்கிறீர்கள்";
    }

    await updateDoc(groupRef, {
  members: arrayUnion(email),
  memberNames: {
    ...(group.memberNames ?? {}),
    [email]: name
  }
});

    return null;
  } catch (error) {
    console.error("Join Group Error:", error);
    return "Group join செய்ய முடியவில்லை";
  }
}



export async function myGroups(email: string): Promise<Group[]> {
  const { collection, getDocs, query, where } = await import("firebase/firestore");

  const q = query(
    collection(db, "groups"),
    where("members", "array-contains", email)
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((document) => document.data() as Group);
}


export async function startDraw(
  code: string,
  adminEmail: string
): Promise<string | null> {
  try {
    const groupRef = doc(db, "groups", code.trim().toUpperCase());
    const groupDoc = await getDoc(groupRef);

    if (!groupDoc.exists()) return "Group கிடைக்கவில்லை";

    const group = groupDoc.data() as Group;

    if (group.admin !== adminEmail) {
      return "Admin மட்டும் Draw செய்ய முடியும்";
    }

    if (group.assignments) {
      return "Draw ஏற்கனவே முடிந்துவிட்டது";
    }

    if (group.members.length < 2) {
      return "Draw செய்ய குறைந்தது 2 members தேவை";
    }

    const members = [...group.members];
    let shuffled: string[] = [];
    let attempts = 0;

    do {
      shuffled = [...members].sort(() => Math.random() - 0.5);
      attempts++;
    } while (
      shuffled.some((member, index) => member === members[index]) &&
      attempts < 1000
    );

    if (shuffled.some((member, index) => member === members[index])) {
      return "Draw செய்ய முடியவில்லை. மீண்டும் முயற்சிக்கவும்";
    }

    const assignments: Record<string, string> = {};

    members.forEach((member, index) => {
      assignments[member] = shuffled[index];
    });

    await updateDoc(groupRef, { assignments });

    return null;
  } catch (error) {
    console.error("Draw error:", error);
    return "Draw செய்ய முடியவில்லை. Firebase Rules சரிபார்க்கவும்.";
  }
}

export function getUserByEmail(email: string): User | undefined {
  const users = read<User[]>("users", []);
  return users.find((u) => u.email === email);
}
export async function saveWishlist(
  code: string,
  email: string,
  wishlist: string
): Promise<string | null> {
  try {
    const groupRef = doc(db, "groups", code.trim().toUpperCase());
    const groupDoc = await getDoc(groupRef);

    if (!groupDoc.exists()) return "Group கிடைக்கவில்லை";

    const group = groupDoc.data() as Group;

    if (!group.members.includes(email)) {
      return "இந்த Group-ல் நீங்கள் Member இல்லை";
    }

    await updateDoc(groupRef, {
      wishlists: {
        ...(group.wishlists ?? {}),
        [email]: wishlist.trim()
      }
    });

    return null;
  } catch (error) {
    console.error("Save Wishlist Error:", error);
    return "Wishlist save செய்ய முடியவில்லை";
  }
}
export async function saveWishlistImage(
  code: string,
  email: string,
  images: string[]
): Promise<string | null> {
  try {
    const groupRef = doc(db, "groups", code.trim().toUpperCase());
    const groupDoc = await getDoc(groupRef);

    if (!groupDoc.exists()) return "Group not found";

    const group = groupDoc.data() as Group;

    if (!group.members.includes(email)) {
      return "You are not a member of this group";
    }

    await updateDoc(groupRef, {
      wishlistImages: {
        ...(group.wishlistImages ?? {}),
        [email]: images
      }
    });

    return null;
  } catch (error) {
    console.error("Save Wishlist Image Error:", error);
    return "Wishlist images save செய்ய முடியவில்லை";
  }
}
export async function saveWishlistLink(
  code: string,
  email: string,
  link: string
): Promise<string | null> {
  try {
    const groupRef = doc(db, "groups", code.trim().toUpperCase());
    const groupDoc = await getDoc(groupRef);

    if (!groupDoc.exists()) return "Group not found";

    const group = groupDoc.data() as Group;

    if (!group.members.includes(email)) {
      return "You are not a member of this group";
    }

    await updateDoc(groupRef, {
      wishlistLinks: {
        ...(group.wishlistLinks ?? {}),
        [email]: link.trim()
      }
    });

    return null;
  } catch (error) {
    console.error("Save Wishlist Link Error:", error);
    return "Wishlist link save செய்ய முடியவில்லை";
  }
}
export async function getMySantaDetails(
  code: string,
  email: string
): Promise<{
  recipientName: string;
  wishlist: string;
  budget: number;
  wishlistImages: string[];
  wishlistLink: string;
} | null> {
  try {
    const groupRef = doc(
      db,
      "groups",
      code.trim().toUpperCase()
    );

    const groupDoc = await getDoc(groupRef);

    if (!groupDoc.exists()) return null;

    const group = groupDoc.data() as Group;

    if (!group.assignments) return null;

    const recipientEmail = group.assignments[email];

    if (!recipientEmail) return null;

    const recipientName =
  group.memberNames?.[recipientEmail] ??
  recipientEmail.split("@")[0];

    return {
      recipientName,
      wishlist: group.wishlists?.[recipientEmail] ?? "No wishlist added yet.",
      wishlistImages: group.wishlistImages?.[recipientEmail] ?? [],
      wishlistLink: group.wishlistLinks?.[recipientEmail] ?? "",
      budget: group.budget
    };
  } catch (error) {
    console.error("My Santa Error:", error);
    return null;
  }
}
export function updateEventDate(
  code: string,
  adminEmail: string,
  eventDate: string
): string | null {
  const groups = read<Group[]>("groups", []);

  const group = groups.find(
    (g) => g.code === code.trim().toUpperCase()
  );

  if (!group) return "Group கிடைக்கவில்லை";

  if (group.admin !== adminEmail) {
    return "Admin மட்டும் Event Date மாற்ற முடியும்";
  }

  if (group.assignments) {
    return "Draw முடிந்துவிட்டது. Event Date மாற்ற முடியாது";
  }

  if (!eventDate) return "Event Date தேர்வு செய்யுங்கள்";

  group.eventDate = eventDate;

  write("groups", groups);

  return null;
}