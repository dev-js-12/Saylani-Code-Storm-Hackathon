import bcrypt from 'bcrypt';
import { AIAnalysis } from '../models/AIAnalysis';
import { Assignment } from '../models/Assignment';
import { Business } from '../models/Business';
import { NGO } from '../models/NGO';
import { NGODonationDetails } from '../models/NGODonationDetails';
import { NGOActivity } from '../models/NGOActivity';
import { NGOParticipation } from '../models/NGOParticipation';
import { NGOProject } from '../models/NGOProject';
import { Report } from '../models/Report';
import { Sponsorship } from '../models/Sponsorship';
import { TankerBooking } from '../models/TankerBooking';
import { TankerProvider } from '../models/TankerProvider';
import { TankerVehicle } from '../models/TankerVehicle';
import { User } from '../models/User';
import {
  AnalysisStatus,
  AssignmentStatus,
  DonationReviewStatus,
  NGOActivityStatus,
  NGOParticipationStatus,
  NGOVerificationStatus,
  ProjectStatus,
  ReportCategory,
  ReportPriority,
  ReportStatus,
  SponsorshipStatus,
  TankerBookingStatus,
  TankerProviderStatus,
  TankerVehicleStatus,
  UserRole,
} from '../types/enums';
import { toGeoPoint } from '../utils/geo';
import { logger } from '../utils/logger';
import { slugify } from '../utils/slug';

const DEMO_IMAGE = {
  WATERLOGGING: '/demo/waterlogging.svg',
  WATER_LEAKAGE: '/demo/leak.svg',
  BLOCKED_DRAIN: '/demo/drain.svg',
  WATER_SHORTAGE: '/demo/shortage.svg',
  OTHER: '/demo/project.svg',
};

async function upsertUser(input: { name: string; email: string; password: string; role: UserRole; phone?: string }) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  return User.findOneAndUpdate(
    { email: input.email },
    { ...input, passwordHash, isActive: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export async function seedDemoData() {
  const citizen = await User.findOne({ email: 'yosef.c@example.com' });
  const admin = await User.findOne({ email: 'tina.r@example.net' });
  const worker = await User.findOne({ email: 'walter.e@example.net' });
  if (!citizen || !admin || !worker) {
    throw new Error('Seed the default citizen, admin, and field worker accounts first');
  }

  const ngoAccounts = [
    { name: 'Karachi Water Relief Foundation', email: 'nina.v@example.com', password: 'NgoDemo@123', areas: ['Orangi Town', 'Lyari'], verified: true, logoUrl: '/ngos/karachi-water-relief-foundation.svg' },
    { name: 'Clean Drain Community Network', email: 'xena.w@example.org', password: 'NgoDemo@123', areas: ['Gulshan-e-Iqbal', 'Shah Faisal Colony'], verified: true, logoUrl: '/ngos/clean-drain-community-network.svg' },
    { name: 'Hope for Clean Water', email: 'zoe.m@example.net', password: 'NgoDemo@123', areas: ['Korangi', 'Landhi'], verified: true, logoUrl: '/ngos/hope-for-clean-water.svg' },
    { name: 'Urban Flood Response Group', email: 'hannah.h@example.com', password: 'NgoDemo@123', areas: ['Malir', 'Korangi'], verified: true, logoUrl: '/ngos/urban-flood-response-group.svg' },
    { name: 'Community Water Support Initiative', email: 'yuki.t@example.com', password: 'NgoDemo@123', areas: ['North Nazimabad', 'Liaquatabad'], verified: true, logoUrl: '/ngos/community-water-support-initiative.svg' },
    { name: 'Green Neighbourhood Foundation', email: 'grace.l@example.com', password: 'NgoDemo@123', areas: ['Clifton', 'Saddar'], verified: true, logoUrl: '/ngos/green-neighbourhood-foundation.svg' },
    { name: 'Safe Water Action Network', email: 'james.b@example.com', password: 'NgoDemo@123', areas: ['Landhi', 'Shah Faisal Colony'], verified: true, logoUrl: '/ngos/safe-water-action-network.svg' },
    { name: 'Karachi Community Relief', email: 'alice.j@example.com', password: 'NgoDemo@123', areas: ['Saddar', 'Lyari'], verified: true, logoUrl: '/ngos/karachi-community-relief.svg' },
  ];

  const ngos = [];
  for (const item of ngoAccounts) {
    const user = await upsertUser({ name: item.name, email: item.email, password: item.password, role: UserRole.NGO });
    const ngo = await NGO.findOneAndUpdate(
      { slug: slugify(item.name) },
      {
        userId: user!._id,
        name: item.name,
        slug: slugify(item.name),
        description: `${item.name} works with neighborhoods on water access, drainage maintenance, and rain preparedness across ${item.areas.join(' and ')}.`,
        mission: 'Support neighborhood water, drainage, and rain preparedness through documented community projects.',
        logoUrl: item.logoUrl,
        contactEmail: item.email,
        phone: '02100000000',
        serviceAreas: item.areas,
        supportedCategories: Object.values(ReportCategory),
        showPublicLocation: true,
        publicLatitude: 24.86 + item.areas.length * 0.01,
        publicLongitude: 67.01 + item.name.length * 0.001,
        verificationStatus: item.verified ? NGOVerificationStatus.VERIFIED : NGOVerificationStatus.PENDING,
        verifiedAt: item.verified ? new Date() : undefined,
        isDemo: true,
        directoryListing: true,
        initials: item.name.split(' ').map((part) => part[0]).join('').slice(0, 3),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    ngos.push(ngo!);
    await NGODonationDetails.findOneAndUpdate(
      { ngoId: ngo!._id },
      {
        ngoId: ngo!._id,
        bankName: 'Habib Bank Limited',
        accountTitle: item.name,
        accountNumber: `00${String(10000000 + ngos.length).slice(-8)}`,
        iban: `PK00HABB00000000${String(10000000 + ngos.length).slice(-8)}`,
        instructions: 'Transfer directly to the published organization account and keep the receipt for your records.',
        paymentLinks: [],
        reviewStatus: DonationReviewStatus.APPROVED,
        reviewedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  const saylaniUser = await upsertUser({
    name: 'Saylani Directory Listing',
    email: 'beth.t@example.com',
    password: 'Directory@123',
    role: UserRole.NGO,
  });
  await NGO.findOneAndUpdate(
    { slug: 'saylani-welfare-international-trust' },
    {
      userId: saylaniUser!._id,
      name: 'Saylani Welfare International Trust',
      slug: 'saylani-welfare-international-trust',
      description:
        'Saylani Welfare International Trust is a Karachi-based welfare organization known for food, medical, education, and clean water support. This WaterWatch directory listing is not a verification or partnership claim.',
      mission: 'Public directory reference for community welfare and clean water support in Karachi.',
      logoUrl: '/ngos/saylani-welfare.png',
      website: 'https://saylaniwelfare.com',
      contactEmail: 'beth.t@example.com',
      serviceAreas: ['Karachi'],
      supportedCategories: [ReportCategory.WATER_SHORTAGE, ReportCategory.OTHER],
      verificationStatus: NGOVerificationStatus.PENDING,
      isDemo: false,
      directoryListing: true,
      initials: 'SW',
      showPublicLocation: false,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const reports = [
    ['Water Leakage Near North Nazimabad Block H', ReportCategory.WATER_LEAKAGE, ReportPriority.HIGH, ReportStatus.UNDER_REVIEW, 24.936, 67.042, 'North Nazimabad Block H', 'Residents have reported continuous water leakage near the main road. Water is collecting along the roadside and may affect nearby traffic. The report has been submitted for review.'],
    ['Waterlogging After Rain on University Road', ReportCategory.WATERLOGGING, ReportPriority.HIGH, ReportStatus.IN_PROGRESS, 24.921, 67.091, 'Gulshan-e-Iqbal University Road', 'Standing rainwater is covering a stretch of University Road after overnight showers. Shopkeepers say the water has not drained since morning.'],
    ['Blocked Drain Outside Orangi Town Market', ReportCategory.BLOCKED_DRAIN, ReportPriority.MEDIUM, ReportStatus.ASSIGNED, 24.946, 66.991, 'Orangi Town market lane', 'A roadside drain is packed with silt and plastic waste. Residents report overflow onto the footpath during light rain.'],
    ['Water Shortage in Korangi Sector 33', ReportCategory.WATER_SHORTAGE, ReportPriority.HIGH, ReportStatus.SUBMITTED, 24.838, 67.128, 'Korangi Sector 33', 'Households on two streets have had irregular supply for four days. Residents are requesting a review and do not claim a confirmed tanker delivery.'],
    ['Street Flooding Near Malir Halt', ReportCategory.WATERLOGGING, ReportPriority.HIGH, ReportStatus.ASSIGNED, 24.893, 67.192, 'Malir Halt approach road', 'Rainwater is pooling near the railway approach. Motorcycles are slowing down, and pedestrians are using the higher shoulder.'],
    ['Leaking Main Line in Saddar Empress Market', ReportCategory.WATER_LEAKAGE, ReportPriority.MEDIUM, ReportStatus.RESOLVED, 24.861, 67.022, 'Saddar Empress Market', 'A cracked supply line was reported beside the market. The record is marked resolved after a field update.'],
    ['Blocked Gutter in Lyari Near Bridge', ReportCategory.BLOCKED_DRAIN, ReportPriority.MEDIUM, ReportStatus.UNDER_REVIEW, 24.868, 66.995, 'Lyari river bridge', 'Residents reported a blocked gutter that holds grey water beside a busy crossing. The report is waiting for administrator review.'],
    ['Water Shortage Complaints in Landhi 5', ReportCategory.WATER_SHORTAGE, ReportPriority.MEDIUM, ReportStatus.IN_PROGRESS, 24.84, 67.19, 'Landhi 5', 'Several buildings reported low pressure in the morning window. The assignment is in progress.'],
    ['Clifton Underpass Waterlogging', ReportCategory.WATERLOGGING, ReportPriority.HIGH, ReportStatus.SUBMITTED, 24.814, 67.03, 'Clifton underpass', 'Commuters reported ankle-deep water at the underpass after rain. This is a citizen report, not a confirmed municipal closure.'],
    ['Overflowing Drain in Shah Faisal Colony', ReportCategory.BLOCKED_DRAIN, ReportPriority.LOW, ReportStatus.RESOLVED, 24.88, 67.15, 'Shah Faisal Colony 2', 'A neighborhood drain overflowed onto a side street. The record is marked resolved after cleanup notes.'],
    ['Night-time Leak Near Nazimabad Chowrangi', ReportCategory.WATER_LEAKAGE, ReportPriority.LOW, ReportStatus.SUBMITTED, 24.915, 67.03, 'Nazimabad Chowrangi', 'A slow leak is visible near the footpath. Residents asked for inspection before the water spreads further.'],
    ['Standing Water Outside a Landhi School', ReportCategory.WATERLOGGING, ReportPriority.MEDIUM, ReportStatus.UNDER_REVIEW, 24.845, 67.2, 'Landhi school road', 'Parents reported standing water at the school gate after rain. Children are walking around the flooded patch.'],
    ['Low Supply in North Nazimabad Block L', ReportCategory.WATER_SHORTAGE, ReportPriority.LOW, ReportStatus.ASSIGNED, 24.94, 67.045, 'North Nazimabad Block L', 'Residents reported weak morning supply. The report is assigned for field review and remains separate from any tanker booking.'],
    ['Broken Cover on a Saddar Drain', ReportCategory.OTHER, ReportPriority.MEDIUM, ReportStatus.SUBMITTED, 24.855, 67.015, 'Saddar Preedy Street', 'A damaged drain cover was reported on a busy pavement. The issue is logged as other until an administrator confirms the category.'],
  ] as const;

  const createdReports = [];
  for (const [index, item] of reports.entries()) {
    const [title, category, priority, status, latitude, longitude, landmark, description] = item;
    const report = await Report.findOneAndUpdate(
      { seedKey: `demo-report-${index + 1}` },
      {
        seedKey: `demo-report-${index + 1}`,
        referenceCode: `WW-KHI-${String(index + 1).padStart(3, '0')}`,
        reporterId: citizen._id,
        title,
        citizenCategory: category,
        category,
        description,
        imageUrl: DEMO_IMAGE[category],
        location: toGeoPoint(latitude, longitude),
        latitude,
        longitude,
        landmark,
        status,
        priority,
        isDemo: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    const analysis = await AIAnalysis.findOneAndUpdate(
      { reportId: report!._id },
      {
        reportId: report!._id,
        status: AnalysisStatus.SUCCESS,
        suggestedCategory: category,
        summary: `${title}. AI summary based on the submitted description. This is advisory and still needs administrator review.`,
        suggestedPriority: priority,
        confidence: 0.72,
        reviewRequired: status !== ReportStatus.RESOLVED,
        aiModel: 'demo-seed',
        provider: 'demo',
        visibleEvidence: ['Citizen description', 'Submitted photograph'],
        fallbackUsed: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    report!.aiAnalysisId = analysis!._id;
    await report!.save();
    createdReports.push(report!);
  }

  const assigned = createdReports.filter((item) => ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED'].includes(item.status));
  for (const report of assigned) {
    const assignment = await Assignment.findOneAndUpdate(
      { reportId: report._id },
      {
        reportId: report._id,
        workerId: worker._id,
        assignedBy: admin._id,
        status: report.status === ReportStatus.RESOLVED ? AssignmentStatus.COMPLETED : report.status === ReportStatus.IN_PROGRESS ? AssignmentStatus.IN_PROGRESS : AssignmentStatus.ASSIGNED,
        notes: 'Field assignment recorded for follow-up.',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    report.assignedWorkerId = worker._id;
    report.assignmentId = assignment!._id;
    await report.save();
  }

  await NGOParticipation.findOneAndUpdate(
    { reportId: createdReports[1]._id, ngoId: ngos[3]._id },
    {
      reportId: createdReports[1]._id,
      ngoId: ngos[3]._id,
      status: NGOParticipationStatus.IN_PROGRESS,
      adminInstructions: 'Coordinate a neighborhood update. Do not mark the complaint resolved.',
    },
    { upsert: true, new: true }
  );
  await NGOActivity.findOneAndUpdate(
    { title: 'University Road community update', ngoId: ngos[3]._id },
    {
      ngoId: ngos[3]._id,
      reportId: createdReports[1]._id,
      title: 'University Road community update',
      description: 'Volunteers recorded standing water and shared a progress note. Complaint resolution remains with administrators.',
      status: NGOActivityStatus.IN_PROGRESS,
      progress: 45,
    },
    { upsert: true, new: true }
  );

  const projects = [
    [0, 'Drain Cleaning and Restoration — Orangi Town', ReportCategory.BLOCKED_DRAIN, 'Orangi Town', 24.946, 66.99, 850000, ProjectStatus.IN_PROGRESS, 55],
    [2, 'Community Water Supply Support — Korangi', ReportCategory.WATER_SHORTAGE, 'Korangi', 24.838, 67.12, 1200000, ProjectStatus.PUBLISHED, 20],
    [1, 'Rainwater Drainage Improvement — Gulshan-e-Iqbal', ReportCategory.WATERLOGGING, 'Gulshan-e-Iqbal', 24.92, 67.09, 1500000, ProjectStatus.IN_PROGRESS, 40],
    [6, 'Emergency Water Support — Landhi', ReportCategory.WATER_SHORTAGE, 'Landhi', 24.84, 67.19, 700000, ProjectStatus.PUBLISHED, 15],
    [3, 'Flood-Affected Street Cleanup — Malir', ReportCategory.WATERLOGGING, 'Malir', 24.893, 67.192, 640000, ProjectStatus.COMPLETED, 100],
    [4, 'Clean Water Awareness — North Nazimabad', ReportCategory.OTHER, 'North Nazimabad', 24.936, 67.042, 280000, ProjectStatus.PUBLISHED, 30],
    [5, 'Clifton Coastal Drain Watch', ReportCategory.BLOCKED_DRAIN, 'Clifton', 24.814, 67.03, 520000, ProjectStatus.PUBLISHED, 10],
    [7, 'Lyari Lane Drainage Support', ReportCategory.BLOCKED_DRAIN, 'Lyari', 24.868, 66.995, 460000, ProjectStatus.IN_PROGRESS, 35],
    [0, 'School Water Point Repair — Shah Faisal Colony', ReportCategory.WATER_SHORTAGE, 'Shah Faisal Colony', 24.88, 67.15, 390000, ProjectStatus.COMPLETED, 100],
    [1, 'Saddar Market Leak Mapping', ReportCategory.WATER_LEAKAGE, 'Saddar', 24.861, 67.022, 310000, ProjectStatus.PUBLISHED, 25],
  ] as const;

  const createdProjects = [];
  for (const [index, item] of projects.entries()) {
    const [ngoIndex, title, category, area, latitude, longitude, budget, status, progress] = item;
    const project = await NGOProject.findOneAndUpdate(
      { slug: slugify(title) },
      {
        ngoId: ngos[ngoIndex]._id,
        title,
        slug: slugify(title),
        description: `${title}. The organization is documenting neighborhood water and drainage work and inviting community support.`,
        problem: `Neighborhood reports in ${area} describe recurring ${category.replaceAll('_', ' ').toLowerCase()} pressure on daily movement and household routines.`,
        solution: 'The project proposes local inspection, community updates, and documented follow-up on the NGO dashboard.',
        category,
        locationName: area,
        latitude,
        longitude,
        serviceArea: area,
        imageUrls: ['/demo/project.svg'],
        budgetPkr: budget,
        durationDays: 60,
        expectedImpact: 'Clearer public information, documented follow-up, and a published funding record.',
        timeline: '8 weeks',
        progress,
        status,
        isDemo: true,
        publishedAt: new Date(),
        updates: [{ note: 'Field volunteers recorded a site visit.', createdAt: new Date() }],
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    createdProjects.push(project!);
  }

  const businessesData = [
    ['Harbor Light Logistics', 'Transport', 'xavier.y@example.org', 'Business@123', 'Clifton'],
    ['Crescent Mart Trading', 'Retail', 'henry.w@example.net', 'Business@123', 'Saddar'],
    ['Indus Office Systems', 'Technology', 'fiona.g@example.com', 'Business@123', 'Shahrah-e-Faisal'],
    ['Bluepeak Textiles', 'Manufacturing', 'w@example.com', 'Business@123', 'Korangi'],
    ['Northstar Clinics', 'Healthcare', 'iris.p@example.org', 'Business@123', 'North Nazimabad'],
  ] as const;

  const businesses = [];
  for (const item of businessesData) {
    const user = await upsertUser({ name: item[0], email: item[2], password: item[3], role: UserRole.BUSINESS, phone: '03001110000' });
    const business = await Business.findOneAndUpdate(
      { slug: slugify(item[0]) },
      {
        userId: user!._id,
        name: item[0],
        slug: slugify(item[0]),
        category: item[1],
        contactPerson: `${item[0]} Desk`,
        email: item[2],
        phone: '03001110000',
        website: 'https://example.com',
        address: `${item[4]}, Karachi`,
        publicRecognition: true,
        isDemo: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    businesses.push(business!);
  }

  const sponsorships = [
    [0, 0, 150000, SponsorshipStatus.PROPOSED, 0, 0],
    [1, 1, 200000, SponsorshipStatus.ACCEPTED, 200000, 0],
    [2, 2, 175000, SponsorshipStatus.COMMITTED, 175000, 0],
    [3, 3, 90000, SponsorshipStatus.RECEIVED_PENDING_VERIFICATION, 90000, 90000],
    [4, 4, 120000, SponsorshipStatus.RECEIVED_VERIFIED, 120000, 120000],
    [5, 0, 80000, SponsorshipStatus.DECLINED, 0, 0],
    [6, 1, 60000, SponsorshipStatus.PROPOSED, 0, 0],
  ] as const;

  for (const [index, item] of sponsorships.entries()) {
    const [projectIndex, businessIndex, amount, status, committed, received] = item;
    const project = createdProjects[projectIndex];
    await Sponsorship.findOneAndUpdate(
      { projectId: project._id, businessId: businesses[businessIndex]._id, amountProposed: amount },
      {
        projectId: project._id,
        ngoId: project.ngoId,
        businessId: businesses[businessIndex]._id,
        amountProposed: amount,
        amountCommitted: committed,
        amountReceived: received,
        message: `Sponsorship offer ${index + 1} for the published neighborhood project.`,
        ngoResponse: status === SponsorshipStatus.DECLINED ? 'The organization declined this offer.' : 'Response recorded on the organization dashboard.',
        status,
        recognitionApproved: status === SponsorshipStatus.RECEIVED_VERIFIED,
        isDemo: true,
      },
      { upsert: true, new: true }
    );
  }

  const tankerData = [
    ['Lyari Flow Tankers', 'zara.a@example.net', 'KHI-WT-101', 2000, 'Lyari', 4500, TankerProviderStatus.VERIFIED, 24.868, 66.995],
    ['Korangi Aqua Movers', 'i@example.net', 'KHI-WT-202', 3000, 'Korangi', 5200, TankerProviderStatus.VERIFIED, 24.838, 67.12],
    ['Landhi Water Wheels', 'k@example.com', 'KHI-WT-303', 2500, 'Landhi', 4800, TankerProviderStatus.VERIFIED, 24.84, 67.19],
    ['Malir Rapid Tankers', 'oscar.d@example.net', 'KHI-WT-404', 1500, 'Malir', 4000, TankerProviderStatus.VERIFIED, 24.893, 67.192],
    ['Gulshan Supply Fleet', 'tom.h@example.org', 'KHI-WT-505', 3500, 'Gulshan-e-Iqbal', 6000, TankerProviderStatus.PENDING, 24.92, 67.09],
    ['Orangi Neighborhood Tankers', 'p@example.com', 'KHI-WT-606', 2000, 'Orangi Town', 4300, TankerProviderStatus.VERIFIED, 24.946, 66.99],
  ] as const;

  const providers = [];
  for (const item of tankerData) {
    const user = await upsertUser({
      name: item[0],
      email: item[1],
      password: 'Tanker@123',
      role: UserRole.TANKER_PROVIDER,
      phone: '03002220000',
    });
    const provider = await TankerProvider.findOneAndUpdate(
      { slug: slugify(item[0]) },
      {
        userId: user!._id,
        name: item[0],
        slug: slugify(item[0]),
        contactPerson: `${item[0]} Desk`,
        email: item[1],
        phone: '03002220000',
        address: `${item[4]}, Karachi`,
        waterSource: 'Municipal filling point listed by the provider.',
        serviceAreas: [item[4], 'Karachi'],
        ratePerDelivery: item[5],
        latitude: item[7],
        longitude: item[8],
        verificationStatus: item[6],
        isDemo: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await TankerVehicle.findOneAndUpdate(
      { providerId: provider!._id, registrationNumber: item[2] },
      {
        providerId: provider!._id,
        registrationNumber: item[2],
        capacityGallons: item[3],
        driverName: 'Assigned driver',
        driverPhone: '03003330000',
        imageUrl: '/demo/tanker.svg',
        availability: TankerVehicleStatus.AVAILABLE,
        isDemo: true,
      },
      { upsert: true, new: true }
    );
    providers.push(provider!);
  }

  const bookings = [
    [0, TankerBookingStatus.REQUESTED, 'Lyari street 4', 24.868, 66.995, 2000],
    [1, TankerBookingStatus.ACCEPTED, 'Korangi Sector 33', 24.838, 67.128, 2500],
    [2, TankerBookingStatus.IN_PROGRESS, 'Landhi 5', 24.84, 67.19, 2000],
    [3, TankerBookingStatus.DELIVERED, 'Malir Halt', 24.893, 67.192, 1500],
    [5, TankerBookingStatus.COMPLETED, 'Orangi Town market', 24.946, 66.991, 2000],
    [0, TankerBookingStatus.CANCELLED, 'Lyari bridge', 24.87, 66.997, 1000],
  ] as const;

  for (const [index, item] of bookings.entries()) {
    const [providerIndex, status, location, latitude, longitude, capacity] = item;
    await TankerBooking.findOneAndUpdate(
      { citizenId: citizen._id, location, status },
      {
        citizenId: citizen._id,
        providerId: providers[providerIndex]._id,
        location,
        latitude,
        longitude,
        capacityGallons: capacity,
        notes: `Booking request ${index + 1}. Live GPS tracking is not shown.`,
        status,
        rating: status === TankerBookingStatus.COMPLETED ? 4 : undefined,
        isDemo: true,
      },
      { upsert: true, new: true }
    );
  }

  logger.info('Presentation data seeded');
}
