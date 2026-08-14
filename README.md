# IoT Intelligent Bin – Fleet Dashboard

A small static fleet-management dashboard for the Intelligent Bin IoT project.

## What it shows

- BIN 01 to BIN 04 simultaneously
- Latest fill level for each Bin ID
- FULL / NOT FULL status
- 60% full threshold
- Sensor distance
- Latest update time
- Number of reporting bins
- Number of full bins
- Automatic refresh every 20 seconds

## ThingSpeak field mapping

- Field 1: Distance (cm)
- Field 2: Fill Level (%)
- Field 3: Bin ID

The Arduino uses the DIP switches to select the Bin ID before uploading.

## Private ThingSpeak channel

The Read API Key is intentionally NOT saved in `script.js`.

When the site opens:

1. Keep Channel ID as `3441057`.
2. Paste the ThingSpeak **Read API Key** into the dashboard.
3. Click **Connect / Refresh**.

The key is kept only in `sessionStorage` for the current browser tab/session.

## Run locally

From this folder:

```powershell
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## GitHub Pages

1. Create a GitHub repository.
2. Upload/push all files in this folder to the `main` branch.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select `main`.
6. Select `/(root)`.
7. Click **Save**.

No framework or build command is required.

## Demo sequence

1. Open dashboard and connect to ThingSpeak.
2. Set DIP switches to a Bin ID.
3. Change ultrasonic fill level.
4. Wait for Arduino/ThingSpeak upload.
5. Dashboard refreshes automatically.
6. Repeat with another Bin ID.
7. All Bin cards retain/display their latest cloud readings.

## DIP mapping used by the Arduino

Physical board:

- DIP 1 → UNO D10
- DIP 2 → UNO D11
- DIP 3 → UNO D12
- DIP 4 → UNO D13

OFF = 0, ON = 1.

For BIN 01–04 while DIP 3 and DIP 4 remain OFF:

| Bin | DIP 1 | DIP 2 | DIP 3 | DIP 4 |
|---|---|---|---|---|
| BIN 01 | OFF | OFF | OFF | OFF |
| BIN 02 | ON | OFF | OFF | OFF |
| BIN 03 | OFF | ON | OFF | OFF |
| BIN 04 | ON | ON | OFF | OFF |

## Security note

Do not commit Wi-Fi passwords, ThingSpeak Write API Keys, Read API Keys, or Alerts API Keys to a public GitHub repository.
Dashboard deployment trigger.
