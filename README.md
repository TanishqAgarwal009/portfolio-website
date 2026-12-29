# Interactive Creative Portfolio

The public portfolio loads published content from the local studio database, falling back to `content.json` before the first save.

## Run locally

From the project directory run

```powershell
python studio_server.py
```

Open [the portfolio](http://localhost:8000/) or [the local editor](http://localhost:8000/admin/dashboard/).

The admin dashboard requires a login. On the first run, the server creates the
login ID `admin` and a strong random password, stores only its salted password
hash, and prints the password once in the server console. Save that password.
To rotate it later, stop the server and run `python studio_server.py --reset-admin`;
the new password will be printed in the console. You can also provide
`PORTFOLIO_ADMIN_USERNAME` and `PORTFOLIO_ADMIN_PASSWORD` environment variables
before starting the server to set your own credentials.

### Contact and messages

Edit email, phone, WhatsApp and optional office location under **Contact Settings**.
Use **Social Links** to add, edit, remove or toggle links on Contact. Save changes
using the local studio server. Contact services
come from enabled doors. The **Messages** section displays submissions and
supports read/unread, replied, archive/restore and deletion. The sidebar badge
counts unread, unarchived messages.

The studio server stores messages and admin credentials in SQLite under the local application data
directory in PortfolioStudio/messages.sqlite3. It protects dashboard files and
admin API requests with expiring login sessions. This server is for local preview
only and must not be exposed as a public production service. A hosted deployment
needs a production-ready authenticated backend before accepting real visitor messages. The plain
python -m http.server command cannot accept messages.

Run message lifecycle tests with python -m unittest discover -s tests -p "test_*.py".

## Local editor

The editor provides forms for the profile, hero, calendar, doors, projects, about, experience, education, testimonials, brands, services, skills, tools, social links and contact details. It also includes case studies and the visual gallery.

### About studio

Use **About Design** to change the headline, separate About artwork and archive caption. Use **About People** to edit, add, enable, reorder or remove people. The first enabled person supplies the main introduction and may upload a portrait that takes priority over the general About artwork. Other enabled people appear below the first screen. **Creative Skills** and **Software & Tools** manage the expandable skills list and tool tiles.

**About Numbers** controls the four statistic cards. The initial values are illustrative values from the reference image and should be replaced with verified figures. **Journey Settings** controls the year and introduction. **Journey Milestones** controls the ordered, enabled entries in the split-screen timeline. The initial milestones are editable examples.

### Gate galleries

In **Projects**, add a project, select the gates under **Show in gates**, and enter its title and description. Upload images or videos in **Project media**, add a project URL, and optionally enter an Instagram reel URL. Set the status to published and choose **Save changes**. Existing projects continue to match their original categories until gate selections are changed.

For reliable hover playback, upload a short video under **Hover preview video**. Without one, a reel link attempts to display Instagram's embedded preview on hover. Instagram may restrict playback or require sign-in. Clicking a reel opens its Instagram page. Reduced-motion settings disable hover playback.

The local studio server stores uploaded media, published content, editor drafts and admin credentials in its SQLite database. Restart the server after updating its code. The server listens on localhost and should not be exposed publicly. A hosted deployment needs a production backend and authentication.

Use **Preview draft** for a browser-local preview. **Save changes** publishes to the local database and refreshes open portfolio tabs. **Export published JSON** exports content references; database-backed media must also be available on the studio server.

Run the rendering and scroll tests with `node --test tests/*.test.cjs`.

## Public content

The first item in a project's `media` array is its cover. Entries use `type` with `image` or `video`, `src` and `alt`. Door categories match project category names. The profile and projects in the repository are fictional examples.

The public contact form opens a prefilled WhatsApp chat when configured.

### WhatsApp contact

In **Contact Settings**, enter the WhatsApp number with its country code and optionally edit the greeting. Use **Save changes** in the local editor to publish to the studio database. The visitor must tap **Send** in WhatsApp. Without a configured number, the contact form is unavailable.
