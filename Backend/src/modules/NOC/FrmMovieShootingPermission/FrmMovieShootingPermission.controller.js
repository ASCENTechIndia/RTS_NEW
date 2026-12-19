const service = require("./FrmMovieShootingPermission.service");

async function submitMovieShootingPermission(req, res, next) {
  try {
    const payload = {
      ...req.body,
      ulbId: req.body.ulbId || req.user?.ulbId || 3,
      corpId: req.body.corpId ?? req.user?.corpId ?? 0,
      serviceId: req.body.serviceId || 934,
      userId: req.user?.id || req.body.userId || "0",
      ipAddress:
        req.body.ipAddress ||
        req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
        req.socket?.remoteAddress ||
        "",
    };

    const data = await service.submitMovieShootingPermissionService(payload);

    return res.status(200).json({
      ok: true,
      message: data.message,
      data: {
        errCode: data.errCode,
        applicationNumber: data.applicationNumber,
        applicationId: data.applicationId,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  submitMovieShootingPermission,
};
