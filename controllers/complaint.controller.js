import Complaint from "../models/complaint.model.js";
import { getUserId } from "../utils/getUserId.js";
import { Op } from "sequelize"; 

export const createComplaint = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { room, title, description, photo, category } = req.body;

    if (!room || !title || !description || !category) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const newComplaint = await Complaint.create({
      userId,
      room,
      title,
      description,
      photo,
      category,
    });

    res.status(201).json({
      message: "Complaint created successfully",
      complaint: newComplaint,
    });
  } catch (error) {
    res.status(500).json({ message: "Error creating complaint", error });
  }
};

export const viewComplaint = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const complaints = await Complaint.findAll({ where: { userId } });

    res.status(200).json({
      message: "Complaints retrieved successfully",
      complaints,
    });
  } catch (error) {
    res.status(500).json({ message: "Error retrieving complaints", error });
  }
};

export const viewComplaintDetails = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const complaint = await Complaint.findOne({
      where: {
        id,
        userId,
      },
    });

    if (!complaint) {
      return res.status(404).json({
        message: "Complaint not found or you are not authorized to view it.",
      });
    }

    res.status(200).json({
      message: "Complaint retrieved successfully",
      complaint,
    });
  } catch (error) {
    res.status(500).json({ message: "Error retrieving complaint", error });
  }
};
