# GSAL Progress Dashboard

**GeoScape Analytics Lab (GSAL)** · Est. 1st April 2026 · Lab Incharge: **Dr. Adeel Ahmad**
Institute of Geography, University of the Punjab, Lahore

A members-only web portal where every lab member posts progress, tracks milestones and shares datasets. The Lab Incharge gets his own desk for announcements, task assignments, projects and publications. It runs entirely on GitHub: no server, database or hosting bill.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS 4 · GitHub REST API · GitHub Pages and Actions

---

## Features

| Section | What it does |
|---|---|
| **Dashboard** | Lab header, key numbers, who updated this week (colour-coded by how recent), announcements, open tasks and a lab-wide activity feed |
| **Lab Members** | One section per member: profile, research title, milestone progress ring, weekly updates (work done, next steps, blockers, hours, tags), assigned tasks, datasets contributed |
| **Incharge's Desk** | Dr. Adeel Ahmad's workspace: announcements (pin to dashboard), tasks assigned to members, lab projects, a publication pipeline from idea to published, and the lab roster |
| **Datasets** | A searchable catalogue (category, format, region, time span, source, license, tags) with file upload and download, plus links for large data |

Members edit **only their own section**. The Incharge can edit everything. Everyone else can view.

## How access works

```
 Public repo: gsal-portal          Private repo: gsal-portal-data
 (the app, on GitHub Pages)  ───▶  (all lab data: JSON + files)
         holds no data              only lab members are collaborators
```

* The portal page is just the app. It contains no lab data.
* All progress, datasets and the Incharge's content live in a **private** repo, `gsal-portal-data`.
* A member signs in with a GitHub token that can reach that private repo. A GitHub account that isn't a collaborator is refused at the login screen.
* Every save is a **git commit under the member's own name**, so the repo history is a full audit trail.

> Note: the "only edit your own section" rule is enforced by the app. A collaborator who knows git could still edit any file in the data repo directly. The commit history always shows who did it, and any change can be reverted.

---

## One-time setup (Lab Incharge or org owner)

### Option A: setup script (about 2 minutes)
Requires the [GitHub CLI](https://cli.github.com) and `gh auth login` as an owner of the `geoscapeanalyticslab` org.

```bash
npm install            # once, to create package-lock.json
bash scripts/setup.sh
```

The script creates the private data repo from `data-template/`, creates the public app repo, and turns on GitHub Pages.

### Option B: by hand
1. Create a **private** repo `geoscapeanalyticslab/gsal-portal-data` and upload the contents of `data-template/`.
2. Create a repo `geoscapeanalyticslab/gsal-portal` and push this project to it (run `npm install` first so `package-lock.json` exists).
3. In the app repo, open **Settings → Pages → Source: GitHub Actions**. Each push to `main` then deploys automatically.
4. The portal is at **https://geoscapeanalyticslab.github.io/gsal-portal/**

### Give members access
1. In `gsal-portal-data`, open **Settings → Collaborators → Add people** and add each member with **Write** access.
2. In the portal, open **Incharge's Desk → Lab roster**. Enter each member's GitHub username. These are pre-filled from the website for Mehdi, Shahzaib, Somia, Raheel, Muddasir and Dr. Adeel. Sadia, Iqra, Nimra, Bilal and Hamna still need theirs.
3. To remove someone, remove them as a collaborator and untick *Active* in the roster. Their history is kept.

## Each member's first sign-in
1. Open this link: [Create a fine-grained token](https://github.com/settings/personal-access-tokens/new).
   *Resource owner:* `geoscapeanalyticslab` · *Repository access:* only `gsal-portal-data` · *Permissions → Contents:* **Read and write**.
   (An org owner may need to approve the token: **Org settings → Personal access tokens**.)
2. Paste the token into the portal and tick "Keep me signed in". The login page has the same steps under "First time?".

---

## Datasets: size limits
* Files of **up to 25 MB each** upload straight into the private repo. Zip shapefiles first.
* For larger rasters or stacks, put them on Google Drive, Zenodo, a GEE asset or a GitHub Release, and add the **link** to the dataset entry. The catalogue entry is what matters for finding data.
* GitHub recommends keeping a repo under about 5 GB in total.

## Develop locally
```bash
npm install
npm run dev          # http://localhost:5173 (use "Explore the demo" or a real token)
npm run build        # production build to dist/
npm run build:demo   # single-file demo with sample data, in dist-demo/index.html
```
To point at a different data repo, copy `.env.example` to `.env`, or set the Actions variables `DATA_OWNER`, `DATA_REPO` and `DATA_BRANCH`.

## Project layout
```
src/
  lib/        config, types, GitHub storage layer (backend.ts), app state (store.tsx), roster seed
  components/ layout and UI kit
  pages/      Login, Dashboard, Members, MemberPage, Incharge, Datasets
data-template/  starting contents for the private data repo
scripts/setup.sh
.github/workflows/deploy.yml
```
