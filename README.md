# inCodeMap
---
inCodeMap is a tool that allows you to visualize and analyze the structure of your codebase. It provides insights into the relationships between different components, helping you understand how your code is organized and how it can be improved.

---
Run the following command to start inCodeMap:
Create a virtual environment and activate it :
```bash
python -m venv .venv
.venv\Scripts\activate  # On Windows
source .venv/bin/activate  # On macOS/Linux
```

Install the required dependencies : 
```bash
pip install -r requirements.txt
```

Run the backend :
```bash
fastapi dev backend/app/main.py
```

Open docker desktop and run the following command in new terminal to run the database :
```bash
docker compose up -d
```