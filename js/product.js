const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const MAX_IMAGES = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
let uploadedImages = editUploadedImages !== null ? editUploadedImages : [];
let countImages =
  editUploadedImages !== null
    ? MAX_IMAGES - (editUploadedImages.length + 1)
    : MAX_IMAGES;
let otherImages = [];
let inputLength = 0;

// Handle file input changes
document
  .getElementById("fileInput")
  .addEventListener("change", function (event) {
    const files = Array.from(event.target.files);

    // Check total count
    if (uploadedImages.length + files.length > MAX_IMAGES) {
      alert(`You can only upload up to ${MAX_IMAGES} images.`);
      return;
    }

    files.forEach((file) => {
      // Check allowed types
      if (!ALLOWED_TYPES.includes(file.type)) {
        alert(
          `Invalid file type: ${file.name}. Only JPG, PNG, GIF, and WEBP are allowed.`
        );
        toastr.error(
          `Invalid file type: ${file.name}. Only JPG, PNG, GIF, and WEBP are allowed.`
        );
        return;
      }

      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        alert(`File ${file.name} exceeds the 2MB size limit.`);
        toastr.error(`File ${file.name} exceeds the 2MB size limit.`);
        return;
      }

      // Read file as DataURL
      const reader = new FileReader();
      reader.onload = function (e) {
        addMediaItem(e.target.result, file);
      };
      reader.readAsDataURL(file);
    });
  });

function addMediaItem(src, file) {
  // Example check: Product name is required before uploading
  // if ($("#productName").val() === "") {
  //   toastr.error("Please enter product name");
  //   return;
  // }

  if (uploadedImages.length >= MAX_IMAGES || countImages === 0) {
    alert(`Maximum of ${MAX_IMAGES} images reached.`);
    toastr.error("Maximum of 5 images reached.");
    return;
  }

  // Prepare FormData for AJAX upload
  let formData = new FormData();
  formData.append("image", file);
  formData.append("product_name", $("#productName").val());
  formData.append(csrf, $('meta[name="csrf-token"]').attr("content"));

  // AJAX request to upload the image
  $.ajax({
    url: "/media/upload", // Adjust for your CI4 route
    type: "POST",
    data: formData,
    processData: false,
    contentType: false,
    success: function (response) {
      if (response.success) {
        toastr.success("Image uploaded successfully");
        const uploadedSrc = `${base_url}/${response.image_url}`;

        uploadedImages.push({
          src: uploadedSrc,
          file,
        });

        // If first image and no existing images, set as main
        if (uploadedImages.length === 1 && editUploadedImages == null) {
          setMainImage(uploadedSrc);
          //set data-id to the delete button
          //$(".delete-btn-main").attr("data-id", response.id);
        } else {
          addThumbnail(uploadedSrc);
          //set data-id to the delete button
          //$(".delete-btn").attr("data-id", response.id);
        }

        if (countImages > 0) {
          countImages--;
          document.querySelector(".remaining").textContent = countImages;
        }
      } else {
        toastr.error(response.error || "Failed to upload image.");
      }
    },
    error: function (xhr, status, error) {
      toastr.error("An error occurred while uploading the image.");
      console.error(error);
    },
  });
}

function setMainImage(src) {
  const currentMainImage = document.querySelector("#mainImageBox img");
  const clickedThumbnail = document.querySelector(
    `#mediaGrid img[src="${src}"]`
  );

  if (clickedThumbnail) {
    const oldMainSrc = currentMainImage ? currentMainImage.src : null;

    // Remove the clicked image from thumbnails
    clickedThumbnail.closest(".col").remove();
    //set thumbnail src to old main image
    if (currentMainImage) {
      $(clickedThumbnail).attr("src", currentMainImage.src);
    }else{
      $(clickedThumbnail).closest(".col").remove();
    }
    //add the old main image to the thumbnails

    // Move old main image to the thumbnails if it exists
    if (oldMainSrc) {
      addThumbnail(oldMainSrc);
    }
  }

  document.getElementById("mainImageBox").innerHTML = `
        <div class="position-relative">     
           <img src="${src}" class="w-100 h-100">
        </div>
        `;

  $(".action").html(
    `<a href="javascript:;" data-href="${src}" class="btn btn-primary btn-sm mt-2" onclick="enlargeImageFromLink(this,true)">Enlarge Image</a>
    <a href="javascript:;"  class="btn btn-primary btn-sm mt-2 delete-btn-main" data-id="" onclick="deleteMainImage(this)"><i class="fas fa-trash"></i></a>`
  );

  // Hide the "Set as Main" button in the modal when this image is the main one
  document.getElementById("setAsMainBtn").style.display = "none";
  //clone the hidden field and set the value to the image name

  //remove the site url just get the image name and path
  main_src = src.split("/").pop();
  // $("#mainImage").val(main_src);
  //check if the image is already in the main image array
  //remove duplicate main images

  $(".isMainImage").val(main_src);

  // $('.image-uploader').append(`<input type="hidden"  data-is-main="1" name="images[]" value="${main_src}" />`);
  // $('.image-uploader').find('input').each(function(){
  //   if($(this).val() == main_src){
  //     $(this).attr('data-is-main',1);
  //   }
  //   //if main image is not set add it to the main image array
  //   // if($(this).attr('data-is-main') == 1){
  //   //   $(this).remove();
  //   //  // $('.image-uploader').append(`<input type="hidden"  data-is-main="1" name="images[]" value="${main_src}" />`);
  //   // }

  // });

  // $('.image-uploader').append(`<input type="hidden"  data-is-main="1" name="images[]" value="${main_src}" />`);

  //set main in server
}

function addThumbnail(src) {
  const item = document.createElement("div");
  item.classList.add("col");
  item.innerHTML = `
        <div class="grid-item position-relative border rounded p-1 text-center">
            <img src="${src}" class="w-100 h-100" onclick="enlargeImage(this)">
            <button class="set-main-btn btn btn-sm btn-primary mt-1" onclick="setMainImage('${src}')">Set as Main</button>
            <button class="delete-btn btn btn-sm btn-outline-dark mt-1" data-id="" onclick="deleteImage(event, this, '${src}')">
                <i class="fas fa-trash"></i>
            </button>
        </div>`;

  document.getElementById("mediaGrid").appendChild(item);

  //if the image is not the main image add it to the other images array
  osrc = src.split("/").pop();
  if ($(".isMainImage").val() != src) {
    $(".image-uploader").append(
      `<input type="hidden"  data-is-main="0" name="images[]" value="${osrc}" />`
    );
  }
  

  //remove duplicate entries in .image-uploader
  // $(".image-uploader input")
  //   .filter(function () {
  //     return $(this).val() === osrc;
  //   })
  //   .remove();

  //   osrc = src.split("/").pop();
  //   otherImages.push(osrc);
  //   $("#otherImages").val(otherImages);
  // }

  //remove main image from .image-uploader
}

function deleteImage(event, buttonElement, imageSrc) {
  event.stopPropagation();
  const item = buttonElement.closest(".col");
  if (!item) return;

  //get data-id from the delete button
  const id = $(buttonElement).attr("data-id");
  item.remove();

//loop uploadedImages


  // uploadedImages = uploadedImages.filter((img) => img.src!==null && img.src !== imageSrc);

  for (let i = uploadedImages.length - 1; i >= 0; i--) {
    const img = uploadedImages[i];
    // Remove if img.src is null or equals imageSrc
    if (!img?.src || img.src === imageSrc) {
      uploadedImages.splice(i, 1);
    }
  }

  // If deleted image was the current main, set a new main or clear
  const mainImageElement = document.querySelector("#mainImageBox img");
  if (mainImageElement && mainImageElement.src === imageSrc) {
    const nextImage = document.querySelector("#mediaGrid img");
    if (nextImage) {
      setMainImage(nextImage.src);
      nextImage.closest(".col").remove();
    } else {
      document.getElementById(
        "mainImageBox"
      ).innerHTML = `<p>No Image Selected</p>`;
      $(".action").html(``);
    }
  }

  // Delete from server
  const delImage = imageSrc.split("/").pop();

  //  if(uploadedImages.length > 0){
  //   alert(id);
  // }
  
  deleteImageFromServer(delImage,false,id);

 

  // Update count
  countImages++;
  $(".remaining").text(countImages);

  // Remove hidden input that matches the deleted file
  $(".image-uploader input")
    .filter(function () {
      return $(this).val() === delImage;
    })
    .remove();
}

function deleteMainImage(e) {
  const mainImageElement = document.querySelector("#mainImageBox img");
  if (!mainImageElement) return;

  //get data-id from the delete button
  const id = $(e).attr("data-id");

  const mainSrc = mainImageElement.src;
  uploadedImages = uploadedImages.filter((img) => img.src !== mainSrc);

  // Delete from server
  const delImage = mainSrc.split("/").pop();
  deleteImageFromServer(delImage,true,id);

  // if(uploadedImages.length > 0){
  //   deleteProductImageFromServer(1,id);
  // }

  // Clear main image area
  $(".isMainImage").val("");
  document.getElementById(
    "mainImageBox"
  ).innerHTML = `<p>No Image Selected</p>`;
  $(".action").html(``);

  // Update count
  countImages++;
  $(".remaining").text(countImages);
  //set the hidden input value to empty
  $("#mainImage").val("");
}

function enlargeImage(imageElement) {
  const modal = new bootstrap.Modal(document.getElementById("imageModal"));
  const modalImage = document.getElementById("modalImage");
  const setAsMainBtn = document.getElementById("setAsMainBtn");
  const mainIndicator = document.getElementById("mainIndicator");
  const currentMainImage = document.querySelector("#mainImageBox img");

  modalImage.src = imageElement.src;

  if (currentMainImage && currentMainImage.src === imageElement.src) {
    setAsMainBtn.style.display = "none";
    mainIndicator.style.display = "block";
  } else {
    setAsMainBtn.style.display = "block";
    mainIndicator.style.display = "none";
    setAsMainBtn.onclick = function () {
      setMainImage(modalImage.src);
      modal.hide();
    };
  }
  modal.show();
}

function enlargeImageFromLink(linkElement, isMainImage = false) {
  const modal = new bootstrap.Modal(document.getElementById("imageModal"));
  const modalImage = document.getElementById("modalImage");
  const setAsMainBtn = document.getElementById("setAsMainBtn");
  const mainIndicator = document.getElementById("mainIndicator");
  const currentMainImage = document.querySelector("#mainImageBox img");

  // Get image source from link attribute
  const linkSrc = linkElement.getAttribute("data-href");
  modalImage.src = linkSrc;

  if (isMainImage || (currentMainImage && currentMainImage.src === linkSrc)) {
    setAsMainBtn.style.display = "none";
    mainIndicator.style.display = "block";
  } else {
    setAsMainBtn.style.display = "block";
    mainIndicator.style.display = "none";
    setAsMainBtn.onclick = function () {
      setMainImage(modalImage.src);
      modal.hide();
    };
  }

  modal.show();
}

// Example form submit validation
$("#addProductForm").submit(function (event) {
  event.preventDefault();
  let form = this;
  let isValid = true;

  // Basic HTML5 validation
  if (!form.checkValidity()) {
    event.stopPropagation();
    $(form).addClass("was-validated");
    isValid = false;
  }

  // Validate product description
  if ($.trim($("#productDescription").val()) === "") {
    toastr.error("Please enter a product description.");
    $("#productDescription").addClass("is-invalid");
    isValid = false;
  } else {
    $("#productDescription").removeClass("is-invalid").addClass("is-valid");
  }

  // Validate main image (as hidden field)
  if ($.trim($("#mainImage").val()) === "") {
    toastr.error("Please set a main image.");
    $("#imageUpload").addClass("is-invalid");
    isValid = false;
  } else {
    $("#imageUpload").removeClass("is-invalid").addClass("is-valid");
  }

  if (isValid) {
    form.submit();
  }
});

//deleteProductImageFromServer
//  function deleteProductImageFromServer(type,id) {
//     $.ajax({
//       url: "product/delete-image-server", // Your CI4 route
//       type: "POST",
//       data: {
//         pid: id,
//         ptype: type,
//         _token: $('meta[name="csrf-token"]').attr("content"),
//       },
//       success: function (response) {
//         if (response.success) {
//           toastr.success("Image deleted successfully");
//         } else {
//           toastr.error(response.error || "Failed to delete image.");
//         }
//       },
//       error: function (xhr, status, error) {
//         toastr.error("An error occurred while deleting the image.");
//         console.error(error
//     )}
//   });
// }

// Delete image from server
function deleteImageFromServer(imageUrl,main=false,id=0) {
  $.ajax({
    url: "/media/delete", // Your CI4 route
    type: "POST",
    data: {
      image_url: imageUrl,
      pid: $("#product_id").val(),
      type: "product",
      image_id: id,
      is_main: main,
      _token: $('meta[name="csrf-token"]').attr("content"),
    },
    success: function (response) {
      if (response.success) {
        toastr.success("Image deleted successfully");
      } else {
        toastr.error(response.error || "Failed to delete image.");
      }
    },
    error: function (xhr, status, error) {
      toastr.error("An error occurred while deleting the image.");
      console.error(error);
    },
  });
}

/* 
  Below are your existing DOM ready handlers for text/editor validation
  and tags input. Adjust as needed.
*/
$(document).ready(function () {
  $(".remaining").text(countImages);

  const MIN_DESCRIPTION_LENGTH = 30;
  const MAX_DESCRIPTION_LENGTH = 500;

  $("#productDescription").trumbowyg({
    svgPath: "https://cdn.jsdelivr.net/npm/trumbowyg/dist/ui/icons.svg",
    btns: [
      ["formatting"],
      ["strong", "em", "del"],
      ["link"],
      ["justifyLeft", "justifyCenter", "justifyRight", "justifyFull"],
      ["unorderedList", "orderedList"],
      ["removeformat"],
    ],
    autogrow: false,
  });

  $("#productDescription").on("tbwchange", function () {
    const rawContent = $("#productDescription").trumbowyg("html");
    const plainTextContent = $("<div>").html(rawContent).text().trim();
    const inputLength = plainTextContent.length;

    if (inputLength < MIN_DESCRIPTION_LENGTH) {
      $("#descriptionValidationMessage")
        .show()
        .html(
          `Too short. Include details like brand, color, size, specs, etc. ${inputLength}/${MAX_DESCRIPTION_LENGTH}`
        );
      $(".trumbowyg-box").addClass("border border-danger");
    } else {
      $("#descriptionValidationMessage").hide();
      $(".trumbowyg-box").removeClass("border border-danger");
    }

    if (inputLength > MAX_DESCRIPTION_LENGTH) {
      const truncatedText = plainTextContent.substring(
        0,
        MAX_DESCRIPTION_LENGTH
      );
      $("#productDescription").trumbowyg("html", truncatedText);
    }
  });

  $(".trumbowyg-editor").css({
    height: "150px",
    overflow: "auto",
  });

  // Initialize Bootstrap Tags
  $("#items-tags").tagsinput({
    trimValue: true,
    confirmKeys: [13, 44],
  });

  // Example name-length validation
  const productNameInput = document.getElementById("productName");
  const validationMessage = document.getElementById("validationMessage");
  const MIN_LENGTH = 3;
  const MAX_LENGTH = 80;

  productNameInput.addEventListener("input", function () {
    const inputLength = productNameInput.value.trim().length;
    if (inputLength < MIN_LENGTH) {
      validationMessage.style.display = "block";
      validationMessage.innerHTML = `Too short. Include more details (brand, colour, etc.). ${inputLength}/${MAX_LENGTH}`;
      productNameInput.classList.add("border-danger");
    } else {
      validationMessage.style.display = "none";
      productNameInput.classList.remove("border-danger");
    }
  });
});
