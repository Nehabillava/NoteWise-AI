import json
import os
import sys

# Let this script import rag.py from the backend folder
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
from supabase import create_client

from rag import answer_question, embed_text

load_dotenv()

TOP_K = 5

db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_PUBLISHABLE_KEY"])
db.auth.sign_in_with_password(
    {"email": os.environ["TEST_EMAIL"], "password": os.environ["TEST_PASSWORD"]}
)

questions = json.load(open(os.path.join(os.path.dirname(__file__), "questions2.json")))

hits, answerable, refused, unanswerable = 0, 0, 0, 0

for item in questions:
    matches = (
        db.rpc(
            "match_chunks",
            {"query_embedding": embed_text(item["question"]), "match_count": TOP_K},
        )
        .execute()
        .data
    )
    found_pages = sorted({m["page_number"] for m in matches})

    if item["pages"]:
        answerable += 1
        hit = any(p in found_pages for p in item["pages"])
        hits += hit
        print(f"{'HIT ' if hit else 'MISS'} | {item['question']} | wanted {item['pages']} | got {found_pages}")
    else:
        unanswerable += 1
        answer = answer_question(item["question"], matches)
        ok = "could not find this in your notes" in answer.lower()
        refused += ok
        print(f"{'REFUSED' if ok else 'ANSWERED'} | {item['question']}")
        if not ok:
            print("   ->", answer[:150].replace("\n", " "))

print()
print(f"Retrieval hit rate: {hits}/{answerable} = {hits / answerable:.0%}")
print(f"Correct refusals:   {refused}/{unanswerable} = {refused / unanswerable:.0%}")