# Deleting a note also deletes its cards: none are left orphaned in the queue.

POST {{base}}/notes
Content-Type: application/json
{
  "title": "Temporary note",
  "body": "Will be deleted together with its card."
}
HTTP 201
[Captures]
note_id: jsonpath "$.id"

POST {{base}}/cards
Content-Type: application/json
{
  "note_id": "{{note_id}}",
  "front": "Will this card survive?",
  "back": "No"
}
HTTP 201
[Captures]
card_id: jsonpath "$.id"

DELETE {{base}}/notes/{{note_id}}
HTTP 204

GET {{base}}/cards/{{card_id}}
HTTP 404

GET {{base}}/cards
HTTP 200
[Asserts]
jsonpath "$[*].id" not contains {{card_id}}
