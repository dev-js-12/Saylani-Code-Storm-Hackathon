import { TankerBooking } from '../../models/TankerBooking';
import { TankerProvider } from '../../models/TankerProvider';
import { TankerVehicle } from '../../models/TankerVehicle';
import {
  TankerBookingStatus,
  TankerProviderStatus,
  TankerVehicleStatus,
} from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/apiResponse';
import { haversineMeters } from '../../utils/geo';
import { uploadImageBuffer } from '../../services/cloudinary.service';
import { createNotification } from '../notifications/notification.service';

async function requireProvider(userId: string) {
  const provider = await TankerProvider.findOne({ userId });
  if (!provider) throw new ApiError(404, 'Tanker provider profile not found');
  return provider;
}

export async function listPublicProviders(query: {
  latitude?: number;
  longitude?: number;
  capacityGallons?: number;
  area?: string;
}) {
  const providers = await TankerProvider.find({ verificationStatus: TankerProviderStatus.VERIFIED }).sort({ name: 1 });
  const vehicles = await TankerVehicle.find({ providerId: { $in: providers.map((item) => item._id) } });
  return providers
    .map((provider) => {
      const fleet = vehicles.filter((item) => item.providerId.toString() === provider.id);
      const available = fleet.filter((item) => item.availability === TankerVehicleStatus.AVAILABLE);
      const matching = query.capacityGallons
        ? available.filter((item) => item.capacityGallons >= query.capacityGallons!)
        : available;
      const distanceMeters =
        query.latitude !== undefined && query.longitude !== undefined && provider.latitude && provider.longitude
          ? Math.round(haversineMeters(query.latitude, query.longitude, provider.latitude, provider.longitude))
          : null;
      return {
        id: provider.id,
        slug: provider.slug,
        name: provider.name,
        serviceAreas: provider.serviceAreas,
        ratePerDelivery: provider.ratePerDelivery,
        waterSource: provider.waterSource,
        verificationStatus: provider.verificationStatus,
        isDemo: provider.isDemo,
        availableTankers: matching.length,
        totalTankers: fleet.length,
        capacities: fleet.map((item) => item.capacityGallons),
        distanceMeters,
        latitude: provider.latitude ?? null,
        longitude: provider.longitude ?? null,
      };
    })
    .filter((item) => (query.area ? item.serviceAreas.some((area) => area.toLowerCase().includes(query.area!.toLowerCase())) : true))
    .filter((item) => (query.capacityGallons ? item.availableTankers > 0 : true))
    .sort((a, b) => (a.distanceMeters ?? 999999) - (b.distanceMeters ?? 999999));
}

export async function getPublicProvider(id: string) {
  const provider = await TankerProvider.findOne({
    $or: [{ _id: id }, { slug: id }],
    verificationStatus: TankerProviderStatus.VERIFIED,
  });
  if (!provider) throw new ApiError(404, 'Verified tanker provider not found');
  const vehicles = await TankerVehicle.find({ providerId: provider._id });
  return {
    id: provider.id,
    slug: provider.slug,
    name: provider.name,
    contactPerson: provider.contactPerson,
    phone: provider.phone,
    address: provider.address,
    waterSource: provider.waterSource,
    serviceAreas: provider.serviceAreas,
    ratePerDelivery: provider.ratePerDelivery,
    verificationStatus: provider.verificationStatus,
    isDemo: provider.isDemo,
    vehicles: vehicles.map((item) => ({
      id: item.id,
      registrationNumber: item.registrationNumber,
      capacityGallons: item.capacityGallons,
      availability: item.availability,
      imageUrl: item.imageUrl ?? null,
      isDemo: item.isDemo,
    })),
  };
}

export async function getProviderDashboard(userId: string) {
  const provider = await requireProvider(userId);
  const [vehicles, bookings] = await Promise.all([
    TankerVehicle.find({ providerId: provider._id }),
    TankerBooking.find({ providerId: provider._id }).sort({ updatedAt: -1 }),
  ]);
  return {
    provider,
    metrics: {
      totalTankers: vehicles.length,
      available: vehicles.filter((item) => item.availability === TankerVehicleStatus.AVAILABLE).length,
      busy: vehicles.filter((item) => item.availability === TankerVehicleStatus.BUSY).length,
      pending: bookings.filter((item) => item.status === TankerBookingStatus.REQUESTED).length,
      active: bookings.filter((item) =>
        ([TankerBookingStatus.ACCEPTED, TankerBookingStatus.IN_PROGRESS, TankerBookingStatus.DELIVERED] as TankerBookingStatus[]).includes(item.status)
      ).length,
      completed: bookings.filter((item) => item.status === TankerBookingStatus.COMPLETED).length,
    },
    recent: bookings.slice(0, 6),
  };
}

export async function listProviderVehicles(userId: string) {
  const provider = await requireProvider(userId);
  return TankerVehicle.find({ providerId: provider._id }).sort({ createdAt: -1 });
}

export async function createVehicle(
  userId: string,
  input: { registrationNumber: string; capacityGallons: number; driverName: string; driverPhone?: string },
  image?: Express.Multer.File
) {
  const provider = await requireProvider(userId);
  let imageUrl: string | undefined;
  if (image) {
    imageUrl = (await uploadImageBuffer(image.buffer, 'tankers')).url;
  }
  return TankerVehicle.create({ ...input, providerId: provider._id, imageUrl });
}

export async function updateVehicle(userId: string, id: string, input: Record<string, unknown>) {
  const provider = await requireProvider(userId);
  const vehicle = await TankerVehicle.findOne({ _id: id, providerId: provider._id });
  if (!vehicle) throw new ApiError(404, 'Tanker not found');
  Object.assign(vehicle, input);
  await vehicle.save();
  return vehicle;
}

export async function updateProviderProfile(userId: string, input: Record<string, unknown>) {
  const provider = await requireProvider(userId);
  Object.assign(provider, input);
  await provider.save();
  return provider;
}

export async function createBooking(
  citizenId: string,
  input: { providerId: string; vehicleId?: string; location: string; latitude: number; longitude: number; capacityGallons: number; notes?: string }
) {
  const provider = await TankerProvider.findById(input.providerId);
  if (!provider || provider.verificationStatus !== TankerProviderStatus.VERIFIED) {
    throw new ApiError(404, 'Verified tanker provider not found');
  }
  const booking = await TankerBooking.create({ ...input, citizenId, status: TankerBookingStatus.REQUESTED });
  await createNotification({
    userId: provider.userId.toString(),
    type: 'TANKER_BOOKING',
    title: 'New tanker booking request',
    body: `A citizen requested a ${input.capacityGallons}-gallon delivery.`,
    data: { bookingId: booking.id },
  });
  return booking;
}

export async function listCitizenBookings(citizenId: string) {
  return TankerBooking.find({ citizenId }).sort({ createdAt: -1 }).populate('providerId', 'name slug ratePerDelivery isDemo');
}

export async function listProviderBookings(userId: string) {
  const provider = await requireProvider(userId);
  return TankerBooking.find({ providerId: provider._id }).sort({ createdAt: -1 }).populate('citizenId', 'name phone');
}

export async function respondToBooking(userId: string, id: string, input: { action: 'ACCEPT' | 'REJECT'; vehicleId?: string }) {
  const provider = await requireProvider(userId);
  const booking = await TankerBooking.findOne({ _id: id, providerId: provider._id });
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.status !== TankerBookingStatus.REQUESTED) throw new ApiError(400, 'This booking has already been reviewed');
  if (input.action === 'REJECT') {
    booking.status = TankerBookingStatus.REJECTED;
  } else {
    const vehicle = input.vehicleId
      ? await TankerVehicle.findOne({ _id: input.vehicleId, providerId: provider._id })
      : await TankerVehicle.findOne({
          providerId: provider._id,
          availability: TankerVehicleStatus.AVAILABLE,
          capacityGallons: { $gte: booking.capacityGallons },
        });
    if (!vehicle) throw new ApiError(400, 'No available tanker matches this request');
    booking.status = TankerBookingStatus.ACCEPTED;
    booking.vehicleId = vehicle._id;
    vehicle.availability = TankerVehicleStatus.BUSY;
    await vehicle.save();
  }
  await booking.save();
  await createNotification({
    userId: booking.citizenId.toString(),
    type: 'TANKER_BOOKING',
    title: 'Tanker booking update',
    body: `Your booking is now ${booking.status}.`,
    data: { bookingId: booking.id },
  });
  return booking;
}

export async function updateBookingStatus(
  userId: string,
  id: string,
  input: { status: TankerBookingStatus },
  image?: Express.Multer.File
) {
  const provider = await requireProvider(userId);
  const booking = await TankerBooking.findOne({ _id: id, providerId: provider._id });
  if (!booking) throw new ApiError(404, 'Booking not found');
  const allowed: Record<string, TankerBookingStatus[]> = {
    ACCEPTED: [TankerBookingStatus.IN_PROGRESS, TankerBookingStatus.CANCELLED],
    IN_PROGRESS: [TankerBookingStatus.DELIVERED],
  };
  if (!allowed[booking.status]?.includes(input.status)) {
    throw new ApiError(400, 'That delivery status change is not allowed');
  }
  booking.status = input.status;
  if (image) {
    booking.evidenceUrls.push((await uploadImageBuffer(image.buffer, 'tanker-evidence')).url);
  }
  await booking.save();
  if (input.status === TankerBookingStatus.DELIVERED && booking.vehicleId) {
    await TankerVehicle.findByIdAndUpdate(booking.vehicleId, { availability: TankerVehicleStatus.AVAILABLE });
  }
  return booking;
}

export async function confirmCitizenDelivery(citizenId: string, id: string, input: { rating?: number; complaint?: string }) {
  const booking = await TankerBooking.findOne({ _id: id, citizenId });
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.status !== TankerBookingStatus.DELIVERED) throw new ApiError(400, 'Delivery can be confirmed after the provider marks it delivered');
  booking.status = TankerBookingStatus.COMPLETED;
  booking.rating = input.rating;
  booking.complaint = input.complaint;
  await booking.save();
  return booking;
}

export async function listAdminProviders(query: { status?: TankerProviderStatus; page: number; limit: number }) {
  const filter = query.status ? { verificationStatus: query.status } : {};
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    TankerProvider.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    TankerProvider.countDocuments(filter),
  ]);
  return { items, meta: paginationMeta(query.page, query.limit, total) };
}

export async function reviewProvider(id: string, input: { status: TankerProviderStatus; notes?: string }) {
  const provider = await TankerProvider.findById(id);
  if (!provider) throw new ApiError(404, 'Provider not found');
  provider.verificationStatus = input.status;
  provider.verificationNotes = input.notes;
  await provider.save();
  return provider;
}
