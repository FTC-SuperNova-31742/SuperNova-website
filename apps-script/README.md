# SuperNOVA Pit Scouting Sheets Setup

Use this setup to make the scouting page write and read one Google Spreadsheet.

Verified Web App URL:

Admin Web App:

`https://script.google.com/macros/s/AKfycbzK2UbQb6dhKJZa5NR-RstlESIKMdzR2SgtbEy-2ueLvVH74Ak9sigMNeWxrQ7eJ8v2bg/exec`

Scouting Web App:

`https://script.google.com/macros/s/AKfycbwKqe78cDUPXP2DHvon0yJCDGj0Vl6h0T1jR_APnwPHrXGaKOmGtJ6ygkbO_e8vnNn6Aw/exec`

Connected spreadsheets:

- Scouting spreadsheet: `https://docs.google.com/spreadsheets/d/1uxxjEoRYpS1YpkFnztJhX04xxVE3xNB92xFkl--5Jfc/edit`
- Admin spreadsheet: `https://docs.google.com/spreadsheets/d/1ns9RLojmf8AaNKSYVvqHISWrg9uHx3tzrH2rEga8kwM/edit`

The scouting data tab is `Pit Scouting Data`. The admin spreadsheet contains `Settings`, `Events`, `Resources`, `Announcements`, `Mentors`, `Page Content`, and (when attendance is used) `Attendance Roster`, `Attendance Sessions`, and `Attendance Records`.

1. Create or open the Google Sheet that should store all scouting entries.
2. In the sheet, open **Extensions > Apps Script**.
3. Replace the script editor content with `Code.gs` from this folder.
4. Set **Run as** to the Google account owner and **Who has access** to **Anyone**.
5. Deploy with **Deploy > New deployment > Web app**.
6. Copy the `/exec` Web App URL.
7. Open Scouting, click the Sheets status button, paste the URL, and choose **Save & Connect**.

After deployment:

- `Pit Scouting Data` is updated automatically.
- The public website and admin dashboard must use the same Admin Web App URL. If that deployment URL changes, update `ADMIN_WEB_APP_URL` in `script.js` and `SCRIPT_URL` in `admin/index.html`.
- The upcoming events list combines public admin-managed events with non-private events from the team calendar (`bvmsftc@gmail.com`).
- Admin event edits create, update, and delete matching events in the team Google Calendar.
- Announcements, mentor profiles, and editable page copy are stored in the admin spreadsheet and read by the public website.
- The admin-only Attendance view can import the linked roster's names, team IDs, competition roles, permission-slip status, and attendance history into the admin spreadsheet. It deliberately excludes phone numbers and free-form notes, and does not modify the source spreadsheet.
- After deployment, open Attendance in the admin dashboard and choose **Import existing roster** once. New sessions and attendance changes are stored in the three attendance tabs in the admin spreadsheet; they are not exposed through public website endpoints.
- Photos are uploaded to a Google Drive folder named `SuperNOVA 31742 Pit Scouting Photos`.
- The `Photo URL` column contains a link to each uploaded photo.
- The website checks the sheet on navigation and every 30 seconds.
- Existing entries remain available locally if the Web App is temporarily unreachable.

Redeploy the Apps Script after changing `Code.gs`. The first attendance import also requires the Apps Script owner to have access to the linked roster spreadsheet. Run `getTeamCalendar` from the Apps Script editor once to authorize Calendar access, then use **Deploy > Manage deployments > Edit > Version > New version > Deploy**. Editing the script without deploying a new version does not update the live `/exec` URL. If you create a different deployment instead, update both website URL constants above.

To confirm the correct version is live, open the Admin Web App URL with `?action=public_events`. It should return JSON containing an `events` array; a response containing only the generic `service` field means the URL is still serving an older script version. The admin dashboard also checks its API version and reports when the script needs redeployment. Publish the website repository changes as well.
