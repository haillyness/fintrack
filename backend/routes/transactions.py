from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Transaction, Category
from datetime import date

transactions_bp = Blueprint("transactions", __name__)

def _serialize(t):
    return {
        "id": t.id,
        "amount": float(t.amount),
        "type": t.type,
        "note": t.note,
        "date": t.date.isoformat(),
        "category_id": t.category_id,
    }

@transactions_bp.route("", methods=["GET"])
@jwt_required()
def list_transactions():
    user_id = int(get_jwt_identity())
    q = Transaction.query.filter_by(user_id=user_id)

    month = request.args.get("month")
    if month:
        try:
            y, m = map(int, month.split("-"))
            q = q.filter(db.extract("year", Transaction.date) == y,
                         db.extract("month", Transaction.date) == m)
        except ValueError:
            return jsonify({"error": "month must be YYYY-MM"}), 400

    ctype = request.args.get("type")
    if ctype in ("income", "expense"):
        q = q.filter_by(type=ctype)

    cat_id = request.args.get("category_id")
    if cat_id and cat_id.isdigit():
        q = q.filter_by(category_id=int(cat_id))

    rows = q.order_by(Transaction.date.desc()).all()
    return jsonify([_serialize(t) for t in rows]), 200

@transactions_bp.route("", methods=["POST"])
@jwt_required()
def create_transaction():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    try:
        amount = float(data.get("amount"))
        if amount <= 0:
            raise ValueError
    except (TypeError, ValueError):
        return jsonify({"error": "amount must be a positive number"}), 400

    ttype = (data.get("type") or "").strip().lower()
    if ttype not in ("income", "expense"):
        return jsonify({"error": "type must be 'income' or 'expense'"}), 400

    cat_id = data.get("category_id")
    cat = Category.query.filter_by(id=cat_id, user_id=user_id).first()
    if not cat:
        return jsonify({"error": "category not found"}), 404
    if cat.type != ttype:
        return jsonify({"error": "category type must match transaction type"}), 400

    try:
        tdate = date.fromisoformat(data.get("date") or "")
    except ValueError:
        return jsonify({"error": "date must be YYYY-MM-DD"}), 400

    t = Transaction(
        amount=amount,
        type=ttype,
        note=(data.get("note") or "")[:255],
        date=tdate,
        category_id=cat_id,
        user_id=user_id,
    )
    db.session.add(t)
    db.session.commit()
    return jsonify(_serialize(t)), 201

@transactions_bp.route("/<int:tx_id>", methods=["DELETE"])
@jwt_required()
def delete_transaction(tx_id):
    user_id = int(get_jwt_identity())
    t = Transaction.query.filter_by(id=tx_id, user_id=user_id).first()
    if not t:
        return jsonify({"error": "transaction not found"}), 404
    db.session.delete(t)
    db.session.commit()
    return jsonify({"deleted": tx_id}), 200

@transactions_bp.route("/summary", methods=["GET"])
@jwt_required()
def summary():
    user_id = int(get_jwt_identity())
    rows = Transaction.query.filter_by(user_id=user_id).all()

    income = sum(float(r.amount) for r in rows if r.type == "income")
    expense = sum(float(r.amount) for r in rows if r.type == "expense")

    by_cat = {}
    for r in rows:
        if r.type == "expense":
            cat = Category.query.get(r.category_id)
            label = cat.name if cat else "Unknown"
            by_cat[label] = by_cat.get(label, 0) + float(r.amount)

    return jsonify({
        "income": round(income, 2),
        "expense": round(expense, 2),
        "balance": round(income - expense, 2),
        "expense_by_category": by_cat,
    }), 200