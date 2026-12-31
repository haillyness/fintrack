from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Category

categories_bp = Blueprint("categories", __name__)

@categories_bp.route("", methods=["GET"])
@jwt_required()
def list_categories():
    user_id = int(get_jwt_identity())
    cats = Category.query.filter_by(user_id=user_id).all()
    return jsonify([
        {"id": c.id, "name": c.name, "type": c.type} for c in cats
    ]), 200

@categories_bp.route("", methods=["POST"])
@jwt_required()
def create_category():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    ctype = (data.get("type") or "").strip().lower()

    if not name or ctype not in ("income", "expense"):
        return jsonify({"error": "name and type ('income' or 'expense') required"}), 400

    cat = Category(name=name, type=ctype, user_id=user_id)
    db.session.add(cat)
    db.session.commit()
    return jsonify({"id": cat.id, "name": cat.name, "type": cat.type}), 201

@categories_bp.route("/<int:cat_id>", methods=["DELETE"])
@jwt_required()
def delete_category(cat_id):
    user_id = int(get_jwt_identity())
    cat = Category.query.filter_by(id=cat_id, user_id=user_id).first()
    if not cat:
        return jsonify({"error": "category not found"}), 404
    db.session.delete(cat)
    db.session.commit()
    return jsonify({"deleted": cat_id}), 200