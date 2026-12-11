
import express from "express";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { protect, requireAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, requireAdmin);

// Include every account except admin accounts.
// This also handles customer roles other than "user".
const customerFilter = {
  role: { $not: /^admin$/i }
};

// GET all customers with real order stats
router.get("/users", async (_req, res, next) => {
  try {
    const [users, orderStats] = await Promise.all([
      User.find(customerFilter)
        .select("name email role phone createdAt")
        .sort({ createdAt: -1 })
        .lean(),
      Order.aggregate([
        {
          $group: {
            _id: "$user",
            orderCount: { $sum: 1 },
            totalSpent: {
              $sum: {
                $cond: [{ $ne: ["$orderStatus", "CANCELLED"] }, "$totalAmount", 0]
              }
            },
            lastOrderAt: { $max: "$createdAt" }
          }
        }
      ])
    ]);

    const statsMap = new Map(orderStats.map(s => [String(s._id), s]));
    const enriched = users.map(u => {
      const s = statsMap.get(String(u._id));
      return {
        ...u,
        orderCount: s?.orderCount || 0,
        totalSpent: s?.totalSpent || 0,
        lastOrderAt: s?.lastOrderAt || null
      };
    });

    res.json(enriched);
  } catch (error) {
    next(error);
  }
});

// GET admin dashboard statistics and real analytics
router.get("/stats", async (_req, res, next) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [
      users,
      orders,
      revenueAgg,
      productStatsAgg,
      statusAgg,
      categorySalesAgg,
      dailySalesAgg,
      topProductsAgg,
      lowStockProducts
    ] = await Promise.all([
      User.countDocuments(customerFilter),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { orderStatus: { $ne: "CANCELLED" } } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } }
      ]),
      Product.aggregate([
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            totalStock: { $sum: "$stock" },
            lowStockCount: {
              $sum: { $cond: [{ $and: [{ $gt: ["$stock", 0] }, { $lte: ["$stock", 5] }] }, 1, 0] }
            },
            outOfStockCount: {
              $sum: { $cond: [{ $lte: ["$stock", 0] }, 1, 0] }
            }
          }
        }
      ]),
      Order.aggregate([
        { $group: { _id: "$orderStatus", count: { $sum: 1 } } }
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: "CANCELLED" } } },
        { $unwind: "$items" },
        {
          $lookup: {
            from: "products",
            localField: "items.product",
            foreignField: "_id",
            as: "productDoc"
          }
        },
        {
          $group: {
            _id: { $ifNull: [{ $arrayElemAt: ["$productDoc.category", 0] }, "Other"] },
            revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
            unitsSold: { $sum: "$items.quantity" }
          }
        },
        { $sort: { revenue: -1 } }
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: sevenDaysAgo },
            orderStatus: { $ne: "CANCELLED" }
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: "$totalAmount" },
            orders: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: "CANCELLED" } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            name: { $first: "$items.name" },
            unitsSold: { $sum: "$items.quantity" },
            revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } }
          }
        },
        { $sort: { unitsSold: -1 } },
        { $limit: 5 }
      ]),
      Product.find({ stock: { $lte: 5 } })
        .select("name category stock price imageUrl")
        .sort({ stock: 1, name: 1 })
        .lean()
    ]);

    const productSummary = productStatsAgg[0] || {
      totalProducts: 0,
      totalStock: 0,
      lowStockCount: 0,
      outOfStockCount: 0
    };

    const statusBreakdown = {
      PLACED: 0,
      CONFIRMED: 0,
      PACKED: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0
    };
    for (const s of statusAgg) {
      if (s._id && Object.prototype.hasOwnProperty.call(statusBreakdown, s._id)) {
        statusBreakdown[s._id] = s.count;
      }
    }

    const dailyMap = new Map(dailySalesAgg.map(d => [d._id, d]));
    const dailyRevenue = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const iso = date.toISOString().slice(0, 10);
      const found = dailyMap.get(iso);
      dailyRevenue.push({
        date: iso,
        label: date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        revenue: found?.revenue || 0,
        orders: found?.orders || 0
      });
    }

    res.json({
      users,
      orders,
      orderValue: revenueAgg[0]?.total || 0,
      totalProducts: productSummary.totalProducts,
      totalStock: productSummary.totalStock,
      lowStockCount: productSummary.lowStockCount,
      outOfStockCount: productSummary.outOfStockCount,
      statusBreakdown,
      revenueByCategory: categorySalesAgg.map(c => ({
        category: c._id,
        revenue: c.revenue,
        unitsSold: c.unitsSold
      })),
      dailyRevenue,
      topProducts: topProductsAgg,
      lowStockProducts
    });
  } catch (error) {
    next(error);
  }
});

export default router;
