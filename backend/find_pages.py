from pypdf import PdfReader

reader = PdfReader("sample15.pdf")
pages = [(p.extract_text() or "").lower() for p in reader.pages]

keywords = [
    "bootstrap", "interrupt", "volatile", "device controller",
    "direct memory access", "multiprocessor", "clustered",
    "multiprogramming", "time sharing", "distributed",
    "dual-mode", "timer", "user view", "system view",
]

for k in keywords:
    found = [i for i, t in enumerate(pages, 1) if k in t]
    print(f"{k:22} -> pages {found}")